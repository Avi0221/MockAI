import multer from 'multer';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const lowerName = (file.originalname || '').toLowerCase();
  const isPdf = file.mimetype === 'application/pdf' || lowerName.endsWith('.pdf');
  const isDocx =
    file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx');

  if (ALLOWED_MIME_TYPES.includes(file.mimetype) || isPdf || isDocx) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF and DOCX resume files are supported (max 5MB).'), false);
  }
};

export const uploadResumeMiddleware = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB strict limit
  },
  fileFilter,
}).single('resume');
