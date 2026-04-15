import crypto from 'crypto'
import {
	KMSClient,
	GenerateDataKeyCommand,
	DecryptCommand,
} from '@aws-sdk/client-kms'
import dotenv from 'dotenv'
dotenv.config()

const kmsClient = new KMSClient({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	},
})

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

export async function generateDataKey(kmsKeyId) {
	const command = new GenerateDataKeyCommand({
		KeyId: kmsKeyId,
		KeySpec: 'AES_256',
	})

	const response = await kmsClient.send(command)

	return {
		plaintextKey: response.Plaintext,
		encryptedKey: response.CiphertextBlob,
	}
}

export function encryptBuffer(buffer, key) {
	const iv = crypto.randomBytes(IV_LENGTH)
	const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

	const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()])
	const authTag = cipher.getAuthTag()

	return {
		encryptedData: encrypted,
		iv,
		authTag,
	}
}

export async function decryptDataKey(encryptedKey) {
	const command = new DecryptCommand({
		CiphertextBlob: encryptedKey,
	})

	const response = await kmsClient.send(command)
	return response.Plaintext
}

export function decryptBuffer(encryptedData, key, iv, authTag) {
	const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
	decipher.setAuthTag(authTag)

	const decrypted = Buffer.concat([
		decipher.update(encryptedData),
		decipher.final(),
	])

	return decrypted
}
