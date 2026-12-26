import {
  DeleteObjectsCommand,
  GetObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { v4 as uuid } from "uuid";

const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

const s3 = new S3Client({
  region: process.env.BUCKET_REGION,
  // Fall back to the SDK's default credential chain when keys aren't set.
  ...(accessKeyId && secretAccessKey
    ? { credentials: { accessKeyId, secretAccessKey } }
    : {}),
});

function parseS3Url(url: string) {
  const match = url.match(
    /^https?:\/\/([^.]+)\.s3[.-]([a-z0-9-]+)\.amazonaws\.com\/(.+)$/
  );
  if (!match) throw new Error("Invalid S3 URL");
  return { bucket: match[1], key: decodeURIComponent(match[3]) };
}

/** Uploads a recording and returns its URL. */
export async function uploadAudio(file: {
  body: Buffer;
  filename: string;
  contentType?: string;
}) {
  const safeName = file.filename.replace(/[^a-zA-Z0-9._-]+/g, "-") || "audio";
  const upload = new Upload({
    client: s3,
    params: {
      Bucket: process.env.AWS_BUCKET_NAME!,
      Key: `${uuid()}-${safeName}`,
      Body: file.body,
      ...(file.contentType ? { ContentType: file.contentType } : {}),
    },
  });
  const result = await upload.done();
  return result.Location;
}

/** Downloads a recording that was stored with `uploadAudio`. */
export async function getAudio(url: string) {
  const { bucket, key } = parseS3Url(url);
  const response = await s3.send(
    new GetObjectCommand({ Bucket: bucket, Key: key })
  );
  if (!response.Body) throw new Error("Empty S3 object");
  return {
    bytes: await response.Body.transformToByteArray(),
    contentType: response.ContentType,
  };
}

/**
 * Removes recordings from storage. Failures are logged, not thrown: the
 * database rows are already gone by the time this runs.
 */
export async function deleteAudio(urls: string[]) {
  const keysByBucket = new Map<string, string[]>();
  for (const url of urls) {
    try {
      const { bucket, key } = parseS3Url(url);
      keysByBucket.set(bucket, [...(keysByBucket.get(bucket) ?? []), key]);
    } catch {
      // Not one of ours; leave it alone.
    }
  }
  for (const [bucket, keys] of keysByBucket) {
    try {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })) },
        })
      );
    } catch (error) {
      console.error("Could not delete audio from storage:", error);
    }
  }
}
