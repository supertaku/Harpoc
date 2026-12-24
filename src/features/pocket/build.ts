import Constants from 'expo-constants';

/** True in the evaluation build, which also offers a preview on older Android versions. */
export const evaluation = !!Constants.expoConfig?.extra?.harpocEvaluation;
