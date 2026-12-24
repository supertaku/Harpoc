package com.harpoc.autofillfixture;

import android.app.assist.AssistStructure;
import android.os.CancellationSignal;
import android.service.autofill.AutofillService;
import android.service.autofill.FillCallback;
import android.service.autofill.FillRequest;
import android.service.autofill.SaveCallback;
import android.service.autofill.SaveRequest;
import android.util.Log;

/** Test only. Logs which hints a made-up form sends. It never offers, saves or logs typed text. */
public class StructureDump extends AutofillService {
    @Override public void onFillRequest(FillRequest request, CancellationSignal signal, FillCallback callback) {
        AssistStructure structure = request.getFillContexts().get(request.getFillContexts().size() - 1).getStructure();
        Log.i("HarpocDump", "activity " + structure.getActivityComponent().flattenToShortString() + " flags " + request.getFlags());
        for (int i = 0; i < structure.getWindowNodeCount(); i++) node(structure.getWindowNodeAt(i).getRootViewNode(), 0);
        callback.onSuccess(null);
    }

    @Override public void onSaveRequest(SaveRequest request, SaveCallback callback) { callback.onSuccess(); }

    private void node(AssistStructure.ViewNode n, int depth) {
        boolean web = n.getWebDomain() != null || n.getHtmlInfo() != null;
        if (web || n.getAutofillType() != 0 || String.valueOf(n.getClassName()).contains("Web"))
            Log.i("HarpocDump", depth + " " + n.getClassName() + " id=" + n.getIdEntry() + " type=" + n.getAutofillType()
                    + " input=" + n.getInputType() + " hint=" + n.getHint() + " hints=" + java.util.Arrays.toString(n.getAutofillHints())
                    + " web=" + n.getWebScheme() + "|" + n.getWebDomain() + " focus=" + n.isFocused() + " vis=" + n.getVisibility()
                    + " on=" + n.isEnabled() + " imp=" + n.getImportantForAutofill() + " size=" + n.getWidth() + "x" + n.getHeight()
                    + (n.getHtmlInfo() == null ? "" : " <" + n.getHtmlInfo().getTag() + "> " + n.getHtmlInfo().getAttributes()));
        for (int i = 0; i < n.getChildCount(); i++) node(n.getChildAt(i), depth + 1);
    }
}
