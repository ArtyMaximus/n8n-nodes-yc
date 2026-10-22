import { S3Client } from '@aws-sdk/client-s3';
import { KinesisClient } from '@aws-sdk/client-kinesis';
import { SQSClient } from '@aws-sdk/client-sqs';

/**
 * Credentials interface for AWS SDK-compatible services
 */
export interface IAwsCredentials {
	accessKeyId: string;
	secretAccessKey: string;
}

/**
 * Static-key credentials plus optional S3 endpoint.
 * Empty endpoint and region keep the Yandex Object Storage defaults.
 * Data Streams, Message Queue and Postbox ignore endpoint and region.
 */
export interface IS3Credentials extends IAwsCredentials {
	endpoint?: string;
	region?: string;
}

/** Default Object Storage endpoint when the credential leaves it empty. */
export const YANDEX_S3_ENDPOINT = 'https://storage.yandexcloud.net';

/** Default Object Storage region when the credential leaves it empty. */
export const YANDEX_S3_REGION = 'ru-central1';

/**
 * Common configuration for Yandex Cloud AWS SDK-compatible services
 * that are not Object Storage (Data Streams, Message Queue, Postbox).
 */
const COMMON_AWS_CONFIG = {
	region: YANDEX_S3_REGION,
} as const;

/**
 * Empty endpoint stays on Yandex. A host without a scheme gets https://.
 */
export function resolveS3Endpoint(endpoint?: string): string {
	const value = (endpoint ?? '').trim();
	if (!value) {
		return YANDEX_S3_ENDPOINT;
	}

	const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
	return withScheme.replace(/\/+$/, '');
}

/**
 * Empty region stays on Yandex (ru-central1).
 */
export function resolveS3Region(region?: string): string {
	const value = (region ?? '').trim();
	return value || YANDEX_S3_REGION;
}

/**
 * Amazon S3 buckets with Object Ownership "Bucket owner enforced"
 * reject any ACL header. Yandex Object Storage still accepts ACL.
 */
export function isAmazonS3Endpoint(endpoint?: string): boolean {
	try {
		return new URL(resolveS3Endpoint(endpoint)).hostname.toLowerCase().endsWith('amazonaws.com');
	} catch {
		return false;
	}
}

const YANDEX_ONLY_STORAGE_CLASSES = new Set(['COLD', 'ICE']);

/**
 * Cold and Ice exist only in Yandex Object Storage.
 * On Amazon those values are dropped so the upload uses the bucket default.
 */
export function storageClassForEndpoint(
	storageClass: string | undefined,
	endpoint?: string,
): string | undefined {
	if (!storageClass) {
		return undefined;
	}

	if (isAmazonS3Endpoint(endpoint) && YANDEX_ONLY_STORAGE_CLASSES.has(storageClass)) {
		return undefined;
	}

	return storageClass;
}

/**
 * Creates an S3 client for Yandex Object Storage or Amazon S3.
 * Missing endpoint and region resolve to storage.yandexcloud.net / ru-central1.
 */
export function createS3Client(credentials: IS3Credentials): S3Client {
	return new S3Client({
		region: resolveS3Region(credentials.region),
		endpoint: resolveS3Endpoint(credentials.endpoint),
		credentials: {
			accessKeyId: credentials.accessKeyId,
			secretAccessKey: credentials.secretAccessKey,
		},
		forcePathStyle: false,
	});
}

/**
 * Creates and configures a Kinesis client for Yandex Data Streams.
 *
 * @param credentials - AWS-compatible credentials (access key and secret)
 * @returns Configured KinesisClient instance
 *
 * @example
 * ```typescript
 * const client = createKinesisClient({
 *   accessKeyId: 'YOUR_KEY',
 *   secretAccessKey: 'YOUR_SECRET'
 * });
 * const response = await client.send(new ListStreamsCommand({}));
 * ```
 */
export function createKinesisClient(credentials: IAwsCredentials): KinesisClient {
	return new KinesisClient({
		...COMMON_AWS_CONFIG,
		endpoint: 'https://yds.serverless.yandexcloud.net',
		credentials: {
			accessKeyId: credentials.accessKeyId,
			secretAccessKey: credentials.secretAccessKey,
		},
	});
}

/**
 * Creates and configures an SQS client for Yandex Message Queue.
 *
 * @param credentials - AWS-compatible credentials (access key and secret)
 * @returns Configured SQSClient instance
 *
 * @example
 * ```typescript
 * const client = createSQSClient({
 *   accessKeyId: 'YOUR_KEY',
 *   secretAccessKey: 'YOUR_SECRET'
 * });
 * const response = await client.send(new ListQueuesCommand({}));
 * ```
 */
export function createSQSClient(credentials: IAwsCredentials): SQSClient {
	return new SQSClient({
		...COMMON_AWS_CONFIG,
		endpoint: 'https://message-queue.api.cloud.yandex.net',
		credentials: {
			accessKeyId: credentials.accessKeyId,
			secretAccessKey: credentials.secretAccessKey,
		},
	});
}

/**
 * Generic AWS client factory for custom services.
 * Use this if you need to create a client for a service not covered by the specific factories above.
 *
 * @param ClientClass - AWS SDK client class constructor
 * @param endpoint - Service endpoint URL
 * @param credentials - AWS-compatible credentials
 * @param additionalConfig - Additional client configuration options
 * @returns Configured client instance
 *
 * @example
 * ```typescript
 * const client = createAwsClient(
 *   SESClient,
 *   'https://postbox.api.cloud.yandex.net',
 *   { accessKeyId: 'KEY', secretAccessKey: 'SECRET' }
 * );
 * ```
 */
export function createAwsClient<T>(
	ClientClass: new (config: any) => T,
	endpoint: string,
	credentials: IAwsCredentials,
	additionalConfig?: Record<string, any>,
): T {
	return new ClientClass({
		...COMMON_AWS_CONFIG,
		endpoint,
		credentials: {
			accessKeyId: credentials.accessKeyId,
			secretAccessKey: credentials.secretAccessKey,
		},
		...additionalConfig,
	});
}
