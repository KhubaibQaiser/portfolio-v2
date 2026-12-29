import type { OpenNextConfig } from "@opennextjs/aws/types/open-next";

/**
 * OpenNext build config for the web app. Defaults target AWS Lambda (arm64).
 * The server function uses the streaming wrapper so the AI chat route can stream
 * tokens through the Lambda function URL + CloudFront.
 *
 * No DynamoDB tag cache: stale pages regenerate via the direct queue (self
 * HEAD) into the S3 incremental cache, and CMS saves purge that cache prefix
 * on demand instead of using `revalidateTag` (ADR 0008).
 */
// The deploy build adds the locked server dependencies after bundling.
const config = {
  default: {
    override: {
      wrapper: "aws-lambda-streaming",
      queue: "direct",
    },
  },
  dangerous: {
    disableTagCache: true,
  },
  packageJsonPath: "../../",
} satisfies OpenNextConfig;

export default config;
