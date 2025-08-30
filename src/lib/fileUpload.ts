import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface FileUploadResult {
    url: string;
    publicId: string;
    originalName: string;
    size: number;
    format: string;
}

class FileUploadService {
    // Upload file to Cloudinary
    async uploadFile(file: File, folder: string = 'documents'): Promise<FileUploadResult> {
        try {
            // Convert file to base64
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const base64 = buffer.toString('base64');
            const dataUri = `data:${file.type};base64,${base64}`;

            // Upload to Cloudinary
            const result: UploadApiResponse = await new Promise((resolve, reject) => {
                cloudinary.uploader.upload(
                    dataUri,
                    {
                        folder: `green-hydrogen/${folder}`,
                        resource_type: 'auto',
                        public_id: `${Date.now()}-${file.name.replace(/\.[^/.]+$/, "")}`,
                        allowed_formats: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'],
                        max_file_size: 10000000, // 10MB
                    },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result as UploadApiResponse);
                    }
                );
            });

            return {
                url: result.secure_url,
                publicId: result.public_id,
                originalName: file.name,
                size: result.bytes,
                format: result.format,
            };
        } catch (error) {
            console.error('Error uploading file:', error);
            throw new Error('Failed to upload file');
        }
    }

    // Upload multiple files
    async uploadMultipleFiles(files: File[], folder: string = 'documents'): Promise<FileUploadResult[]> {
        try {
            const uploadPromises = files.map(file => this.uploadFile(file, folder));
            return await Promise.all(uploadPromises);
        } catch (error) {
            console.error('Error uploading multiple files:', error);
            throw new Error('Failed to upload files');
        }
    }

    // Delete file from Cloudinary
    async deleteFile(publicId: string): Promise<boolean> {
        try {
            const result = await cloudinary.uploader.destroy(publicId);
            return result.result === 'ok';
        } catch (error) {
            console.error('Error deleting file:', error);
            return false;
        }
    }

    // Delete multiple files
    async deleteMultipleFiles(publicIds: string[]): Promise<boolean> {
        try {
            const result = await cloudinary.api.delete_resources(publicIds);
            return Object.values(result.deleted).every(status => status === 'deleted');
        } catch (error) {
            console.error('Error deleting multiple files:', error);
            return false;
        }
    }

    // Get file details
    async getFileDetails(publicId: string): Promise<any> {
        try {
            const result = await cloudinary.api.resource(publicId);
            return {
                url: result.secure_url,
                publicId: result.public_id,
                size: result.bytes,
                format: result.format,
                createdAt: result.created_at,
            };
        } catch (error) {
            console.error('Error getting file details:', error);
            throw new Error('Failed to get file details');
        }
    }

    // Generate signed URL for secure access
    generateSignedUrl(publicId: string, options: any = {}): string {
        return cloudinary.url(publicId, {
            sign_url: true,
            type: 'authenticated',
            ...options,
        });
    }

    // Validate file type and size
    validateFile(file: File): { valid: boolean; error?: string } {
        const allowedTypes = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];

        const maxSize = 10 * 1024 * 1024; // 10MB

        if (!allowedTypes.includes(file.type)) {
            return {
                valid: false,
                error: 'File type not allowed. Please upload JPG, PNG, PDF, DOC, DOCX, XLS, or XLSX files.',
            };
        }

        if (file.size > maxSize) {
            return {
                valid: false,
                error: 'File size too large. Maximum size allowed is 10MB.',
            };
        }

        return { valid: true };
    }
}

export const fileUploadService = new FileUploadService();
export default fileUploadService;
