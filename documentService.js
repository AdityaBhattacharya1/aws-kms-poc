import {
	generateDataKey,
	encryptBuffer,
	decryptDataKey,
	decryptBuffer,
} from './encryptionService.js'

import { uploadToS3, downloadFromS3 } from './storageService.js'

const BUCKET = process.env.AWS_S3_BUCKET
const KMS_KEY_ID = process.env.AWS_KMS_KEY_ID

const metadataStore = new Map()

export async function uploadDocument(documentId, fileBuffer) {
	const { plaintextKey, encryptedKey } = await generateDataKey(KMS_KEY_ID)

	const { encryptedData, iv, authTag } = encryptBuffer(
		fileBuffer,
		plaintextKey,
	)

	const s3Key = `documents/${documentId}`

	await uploadToS3(BUCKET, s3Key, encryptedData)

	metadataStore.set(documentId, {
		s3Key,
		encryptedKey,
		iv,
		authTag,
	})
}

export async function downloadDocument(documentId) {
	const metadata = metadataStore.get(documentId)
	if (!metadata) throw new Error('Document not found')

	const encryptedFile = await downloadFromS3(BUCKET, metadata.s3Key)

	const plaintextKey = await decryptDataKey(metadata.encryptedKey)

	const decrypted = decryptBuffer(
		encryptedFile,
		plaintextKey,
		metadata.iv,
		metadata.authTag,
	)

	return decrypted
}
