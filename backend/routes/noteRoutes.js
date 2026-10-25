import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from '../controllers/noteController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createNoteRules,
  listNotesRules,
  noteIdRules,
  updateNoteRules,
} from '../validators/noteValidators.js';

const router = Router();

router.use(protect);

router.get('/', listNotesRules, validate, listNotes);
router.post('/', createNoteRules, validate, createNote);
router.get('/:id', noteIdRules, validate, getNote);
router.patch('/:id', updateNoteRules, validate, updateNote);
router.delete('/:id', noteIdRules, validate, deleteNote);

export default router;