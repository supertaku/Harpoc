package expo.modules.harpocfeedback

import android.content.Context
import net.zetetic.database.DatabaseErrorHandler
import net.zetetic.database.Logger
import net.zetetic.database.NoopTarget
import net.zetetic.database.sqlcipher.SQLiteConnection
import net.zetetic.database.sqlcipher.SQLiteDatabase
import net.zetetic.database.sqlcipher.SQLiteDatabaseHook
import java.io.File
import java.io.RandomAccessFile
import java.security.SecureRandom
import java.util.UUID

// Something newer was saved since this copy was read.
internal class StaleSave : IllegalStateException("A newer copy is saved")

/** Native storage for the opaque vault session. The caller owns the protected key and session. */
internal object VaultStore {
  private const val DATABASE_NAME = "harpoc-vault.db"
  private const val SCHEMA_VERSION = 1
  private const val HEX = "0123456789abcdef"

  // The library's default corruption handler can delete an unreadable database.
  private val preserveCorruptDatabase = DatabaseErrorHandler { _, _ -> }

  private val requireEncryption = object : SQLiteDatabaseHook {
    override fun preKey(connection: SQLiteConnection) {
      // The Android binding reads sqlite_schema immediately after postKey, so check here.
      check(!connection.executeForString("PRAGMA cipher_version", null, null).isNullOrBlank()) {
        "Encrypted database support is unavailable."
      }
      connection.executeRaw("PRAGMA cipher_log_level = NONE", null, null)
    }

    override fun postKey(connection: SQLiteConnection) {
      check(connection.executeForLong("PRAGMA cipher_status", null, null) == 1L) {
        "Database encryption is unavailable."
      }
      check(connection.executeForLong("PRAGMA cipher_use_hmac", null, null) == 1L) {
        "Database authentication is unavailable."
      }
      check(connection.executeForLong("PRAGMA cipher_plaintext_header_size", null, null) == 0L) {
        "Database header encryption is unavailable."
      }
      connection.executeRaw("PRAGMA cipher_memory_security = ON", null, null)
      connection.executeRaw("PRAGMA temp_store = MEMORY", null, null)
    }
  }

  @Synchronized
  fun exists(context: Context): Boolean = databaseFile(context).exists()

  @Synchronized
  fun create(context: Context, key: ByteArray, payload: String) {
    val file = databaseFile(context)
    check(!file.exists()) { "Vault storage already exists." }
    // Built under another name and renamed when complete, so closing the app midway leaves nothing half made.
    val fresh = File(file.path + ".new")
    removeDatabase(fresh)
    create(fresh, key, payload)
    check(load(fresh, key) == payload && fresh.renameTo(file)) { "Vault storage could not be prepared." }
  }

  @Synchronized
  fun load(context: Context, key: ByteArray): String = load(databaseFile(context), key)

  @Synchronized
  fun save(context: Context, key: ByteArray, payload: String) {
    // Never store something the app could not open again.
    checkNotNull(VaultFormat.parse(payload))
    save(databaseFile(context), key, payload, VaultFormat::revision)
  }

  @Synchronized
  fun probe(context: Context): String {
    val file = File(context.noBackupFilesDir, "harpoc-vault-probe-${UUID.randomUUID()}.db")
    val key = ByteArray(32).also(SecureRandom()::nextBytes)
    val wrongKey = key.copyOf().also { it[0] = (it[0].toInt() xor 1).toByte() }
    val firstMarker = "HarpocProbe-${UUID.randomUUID()}"
    val secondMarker = "HarpocProbe-${UUID.randomUUID()}"
    val firstPayload = "{\"password\":\"$firstMarker\"}"
    val secondPayload = "{\"password\":\"$secondMarker\",\"username\":\"測試🔐\"}"

    try {
      create(file, key, firstPayload)
      check(load(file, key) == firstPayload) { "Encrypted database reopen failed." }
      save(file, key, secondPayload)
      check(load(file, key) == secondPayload) { "Encrypted database update failed." }

      val version = withDatabase(file, key, SQLiteDatabase.OPEN_READONLY) { db ->
        db.compileStatement("PRAGMA cipher_version").use { it.simpleQueryForString() }
      }
      ensureRejected(file, wrongKey, "Wrong database key was accepted.")
      check(load(file, key) == secondPayload) { "Wrong-key access altered the database." }

      check(file.length() > 0) { "Encrypted probe database is missing." }
      for (artifact in databaseArtifacts(file).filter(File::isFile)) {
        val bytes = artifact.readBytes()
        try {
          val contents = bytes.toString(Charsets.ISO_8859_1)
          check(!contents.contains(firstMarker) && !contents.contains(secondMarker)) {
            "Probe found plaintext in database files."
          }
          check(!contents.startsWith("SQLite format 3")) { "Database header is plaintext." }
        } finally {
          bytes.fill(0)
        }
      }

      RandomAccessFile(file, "rw").use { handle ->
        // Leave the salt intact and modify a byte in the authenticated page envelope.
        check(handle.length() > 128) { "Probe database is unexpectedly small." }
        handle.seek(128)
        val original = handle.readUnsignedByte()
        handle.seek(128)
        handle.writeByte(original xor 1)
        handle.fd.sync()
      }
      ensureRejected(file, key, "Tampered database was accepted.")
      check(file.isFile) { "Tampered database was deleted." }
      return checkNotNull(version)
    } finally {
      key.fill(0)
      wrongKey.fill(0)
      removeDatabase(file)
    }
  }

  private fun databaseFile(context: Context) = File(context.noBackupFilesDir, DATABASE_NAME)

  private fun create(file: File, key: ByteArray, payload: String) {
    check(databaseArtifacts(file).none(File::exists) && file.createNewFile()) {
      "Vault storage already exists."
    }
    try {
      withDatabase(file, key, SQLiteDatabase.OPEN_READWRITE) { db ->
        transaction(db) {
          db.execSQL("CREATE TABLE vault_state (id INTEGER PRIMARY KEY CHECK (id = 1), payload BLOB NOT NULL)")
          db.execSQL("PRAGMA user_version = $SCHEMA_VERSION")
          writePayload(db, "INSERT INTO vault_state (id, payload) VALUES (1, ?)", payload)
        }
      }
    } catch (failure: Throwable) {
      removeDatabase(file)
      throw failure
    }
  }

  // A journal means a save was cut short. SQLite has to write to put the last good copy back.
  private fun load(file: File, key: ByteArray): String =
    withDatabase(file, key, if (File(file.path + "-journal").exists()) SQLiteDatabase.OPEN_READWRITE else SQLiteDatabase.OPEN_READONLY) { db ->
      checkIntegrity(db)
      requireSchema(db)
      readPayload(db)
    }

  // Lab only. Copies a database in the middle of a save, as if the phone had died, and opens the copy.
  @Synchronized
  internal fun probeInterrupted(context: Context): Boolean {
    val file = File(context.noBackupFilesDir, "harpoc-cut-probe-${UUID.randomUUID()}.db")
    val copy = File(file.path + ".copy")
    val key = ByteArray(32).also(SecureRandom()::nextBytes)
    val before = "{\"password\":\"before\",\"pad\":\"" + "a".repeat(400_000) + "\"}"
    try {
      create(file, key, before)
      withDatabase(file, key, SQLiteDatabase.OPEN_READWRITE) { db ->
        db.rawQuery("PRAGMA cache_size = 2", emptyArray<String>()).use { it.moveToFirst() }
        db.beginTransaction()
        try {
          writePayload(db, "UPDATE vault_state SET payload = ? WHERE id = 1", before.replace("before", "after!").replace('a', 'b'))
          val journal = File(file.path + "-journal")
          check(journal.length() > 0) { "No journal to test." }
          file.copyTo(copy)
          journal.copyTo(File(copy.path + "-journal"))
        } finally { db.endTransaction() }
      }
      val oldWayFails = runCatching {
        withDatabase(copy, key, SQLiteDatabase.OPEN_READONLY) { db -> requireSchema(db); readPayload(db) }
      }.isFailure
      check(load(copy, key) == before) { "The last good copy did not come back." }
      return oldWayFails
    } finally {
      key.fill(0)
      removeDatabase(file)
      removeDatabase(copy)
    }
  }

  // The single result uses a prepared statement instead of a size-limited CursorWindow.
  private fun readPayload(db: SQLiteDatabase): String =
    db.compileStatement("SELECT CAST(payload AS TEXT) FROM vault_state WHERE id = 1").use {
      checkNotNull(it.simpleQueryForString())
    }

  private fun save(file: File, key: ByteArray, payload: String, revision: ((String) -> Long)? = null) =
    withDatabase(file, key, SQLiteDatabase.OPEN_READWRITE) { db ->
      transaction(db) {
        checkIntegrity(db)
        requireSchema(db)
        if (revision != null && revision(payload) != revision(readPayload(db)) + 1) throw StaleSave()
        writePayload(db, "UPDATE vault_state SET payload = ? WHERE id = 1", payload)
      }
    }

  private fun requireSchema(db: SQLiteDatabase) {
    check(db.version == SCHEMA_VERSION) { "Unsupported vault database schema." }
    db.compileStatement("SELECT COUNT(*) FROM vault_state WHERE id = 1 AND typeof(payload) = 'blob'").use {
      check(it.simpleQueryForLong() == 1L) { "Vault database state is missing." }
    }
    db.compileStatement("SELECT COUNT(*) FROM vault_state").use {
      check(it.simpleQueryForLong() == 1L) { "Vault database state is invalid." }
    }
  }

  private fun checkIntegrity(db: SQLiteDatabase) {
    db.rawQuery("PRAGMA cipher_integrity_check", emptyArray<String>()).use {
      check(!it.moveToFirst()) { "Vault database authentication failed." }
    }
    db.rawQuery("PRAGMA quick_check", emptyArray<String>()).use {
      check(it.moveToFirst() && it.getString(0) == "ok" && !it.moveToNext()) {
        "Vault database integrity check failed."
      }
    }
  }

  private fun writePayload(db: SQLiteDatabase, sql: String, payload: String) {
    // BLOB bindings avoid placing credential values in SQL text or string bind-argument traces.
    val bytes = payload.toByteArray(Charsets.UTF_8)
    try {
      db.compileStatement(sql).use { statement ->
        statement.bindBlob(1, bytes)
        check(statement.executeUpdateDelete() == 1) { "Vault database write failed." }
      }
    } finally {
      bytes.fill(0)
    }
  }

  private inline fun <T> transaction(db: SQLiteDatabase, action: () -> T): T {
    db.beginTransaction()
    try {
      val result = action()
      db.setTransactionSuccessful()
      return result
    } finally {
      db.endTransaction()
    }
  }

  private inline fun <T> withDatabase(file: File, key: ByteArray, flags: Int, action: (SQLiteDatabase) -> T): T {
    check(file.isFile) { "Vault database is missing." }
    require(key.size == 32) { "Vault database key is invalid." }
    System.loadLibrary("sqlcipher")
    Logger.setTarget(NoopTarget())

    // Documented SQLCipher raw-key syntax uses 64 ASCII hex digits inside x'…'.
    // Encode directly into mutable bytes so we never construct a key String or SQL statement.
    val encodedKey = ByteArray(67)
    encodedKey[0] = 'x'.code.toByte()
    encodedKey[1] = '\''.code.toByte()
    encodedKey[66] = '\''.code.toByte()
    for (index in key.indices) {
      val value = key[index].toInt() and 0xff
      encodedKey[2 + index * 2] = HEX[value ushr 4].code.toByte()
      encodedKey[3 + index * 2] = HEX[value and 0x0f].code.toByte()
    }

    try {
      return SQLiteDatabase.openDatabase(
        file.absolutePath, encodedKey, null, flags, preserveCorruptDatabase, requireEncryption
      ).use { db ->
        if (flags == SQLiteDatabase.OPEN_READWRITE) {
          db.rawQuery("PRAGMA journal_mode = DELETE", emptyArray<String>()).use {
            check(it.moveToFirst() && it.getString(0).equals("delete", ignoreCase = true)) {
              "Vault journal mode is unavailable."
            }
          }
          db.execSQL("PRAGMA synchronous = FULL")
          db.rawQuery("PRAGMA secure_delete = ON", emptyArray<String>()).use {
            check(it.moveToFirst() && it.getInt(0) == 1) { "Vault secure deletion is unavailable." }
          }
        }
        action(db)
      }
    } finally {
      encodedKey.fill(0)
    }
  }

  private fun ensureRejected(file: File, key: ByteArray, message: String) {
    val accepted = try {
      load(file, key)
      true
    } catch (_: RuntimeException) {
      false
    }
    check(!accepted) { message }
  }

  private fun databaseArtifacts(file: File): List<File> =
    listOf(file, File(file.path + "-journal"), File(file.path + "-wal"), File(file.path + "-shm"))

  private fun removeDatabase(file: File) {
    for (artifact in databaseArtifacts(file)) {
      check(!artifact.exists() || artifact.delete()) { "Temporary vault database cleanup failed." }
    }
  }
}
