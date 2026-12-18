import Resume from '../models/Resume.js';
import User from '../models/User.js';
import { extractResumeText } from '../services/resumeParser.js';
import { parseResumeProfile } from '../services/aiService.js';

export const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a PDF or DOCX resume file.' });
    }

    const { text, fileType } = await extractResumeText(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    if (!text || text.length < 30) {
      return res.status(400).json({
        message: 'Could not extract readable text from this resume. Please upload a text-based PDF or DOCX.',
      });
    }

    const parsedProfile = await parseResumeProfile(text);

    const resume = await Resume.create({
      userId: req.user._id,
      fileName: req.file.originalname,
      fileType,
      extractedText: text,
      parsedProfile,
    });

    await User.findByIdAndUpdate(req.user._id, { activeResumeId: resume._id });

    res.status(201).json({ resume });
  } catch (error) {
    next(error);
  }
};

export const getMyResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ resumes, activeResumeId: req.user.activeResumeId });
  } catch (error) {
    next(error);
  }
};

export const activateResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }

    await User.findByIdAndUpdate(req.user._id, { activeResumeId: resume._id });
    res.json({ activeResumeId: resume._id, resume });
  } catch (error) {
    next(error);
  }
};

export const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }

    if (req.user.activeResumeId?.toString() === resume._id.toString()) {
      const fallback = await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
      await User.findByIdAndUpdate(req.user._id, {
        activeResumeId: fallback ? fallback._id : null,
      });
    }

    res.json({ message: 'Resume deleted.' });
  } catch (error) {
    next(error);
  }
};
