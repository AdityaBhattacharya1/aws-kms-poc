import express from 'express'
import multer from 'multer'
import fs from 'fs'
import swaggerUi from 'swagger-ui-express'
import YAML from 'yamljs'
import dotenv from 'dotenv'
dotenv.config()

import { uploadDocument, downloadDocument } from './documentService.js'

const app = express()
const port = process.env.PORT || 3000

const upload = multer({ dest: 'uploads/' })

const swaggerDocument = YAML.load('./swagger.yaml')

app.use(express.json())
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument))

app.post('/documents/upload', upload.single('file'), async (req, res) => {
	try {
		const documentId = req.body.documentId
		const filePath = req.file.path

		const fileBuffer = fs.readFileSync(filePath)

		await uploadDocument(documentId, fileBuffer)

		fs.unlinkSync(filePath)

		res.json({
			message: 'Document uploaded successfully',
			documentId,
		})
	} catch (error) {
		res.status(500).json({ error: error.message })
	}
})

app.get('/documents/:id', async (req, res) => {
	try {
		const documentId = req.params.id

		const fileBuffer = await downloadDocument(documentId)

		res.setHeader(
			'Content-Disposition',
			`attachment; filename=${documentId}.pdf`,
		)
		res.setHeader('Content-Type', 'application/pdf')

		res.send(fileBuffer)
	} catch (error) {
		res.status(500).json({ error: error.message })
	}
})

app.listen(port, () => {
	console.log(`Server running at http://localhost:${port}`)
	console.log(`Swagger docs at http://localhost:${port}/docs`)
})
