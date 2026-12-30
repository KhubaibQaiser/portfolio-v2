import { Runtime, RuntimeFamily } from "aws-cdk-lib/aws-lambda";

// The pinned CDK release predates the Node.js 26 runtime constant.
export const nodeRuntime = new Runtime("nodejs26.x", RuntimeFamily.NODEJS, {
  supportsInlineCode: true,
});
