import {
	S3Client,
	PutObjectCommand,
	GetObjectCommand,
} from '@aws-sdk/client-s3'
import dotenv from 'dotenv'
dotenv.config()

const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	},
})

export async function uploadToS3(bucket, key, body) {
	const command = new PutObjectCommand({
		Bucket: bucket,
		Key: key,
		Body: body,
	})

	await s3Client.send(command)
}

export async function downloadFromS3(bucket, key) {
	const command = new GetObjectCommand({
		Bucket: bucket,
		Key: key,
	})

	const response = await s3Client.send(command)
	return streamToBuffer(response.Body)
}

function streamToBuffer(stream) {
	return new Promise((resolve, reject) => {
		const chunks = []
		stream.on('data', (chunk) => chunks.push(chunk))
		stream.on('error', reject)
		stream.on('end', () => resolve(Buffer.concat(chunks)))
	})
}
