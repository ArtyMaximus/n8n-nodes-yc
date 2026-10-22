import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

export class YandexCloudStaticApi implements ICredentialType {
	name = 'yandexCloudStaticApi';

	icon = `file:IAM.svg` as Icon;

	displayName = 'Static Access Key (S3 / Yandex Cloud) API';

	documentationUrl = 'https://yandex.cloud/ru/docs/iam/concepts/authorization/access-key';

	properties: INodeProperties[] = [
		{
			displayName: 'Access Key ID',
			name: 'accessKeyId',
			type: 'string',
			required: true,
			default: '',
			description: 'Static access key ID. One key pair is for one bucket.',
		},
		{
			displayName: 'Secret Access Key',
			name: 'secretAccessKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: 'Secret for the access key above',
		},
		{
			displayName: 'S3 Endpoint',
			name: 's3Endpoint',
			type: 'string',
			default: '',
			placeholder: 'https://storage.yandexcloud.net',
			description:
				'Object Storage only. Leave empty for Yandex (https://storage.yandexcloud.net). Amazon example: https://s3.eu-west-1.amazonaws.com. Data Streams, Message Queue and Postbox ignore this field.',
		},
		{
			displayName: 'S3 Region',
			name: 's3Region',
			type: 'string',
			default: '',
			placeholder: 'ru-central1',
			description:
				'Object Storage only. Leave empty for Yandex (ru-central1). Amazon example: eu-west-1. Must match the endpoint region. Data Streams, Message Queue and Postbox ignore this field.',
		},
	];
}
