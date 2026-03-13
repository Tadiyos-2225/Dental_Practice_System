import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getUserById,
searchUsers,
changeUserRole,
getDoctors,
getActiveDoctorCount,
} from '../controllers/userController';
import { authorize
 } from '../middleware/authMiddleware';

const router = Router();
router.get('/doctors', getDoctors);
router.get('/activedoctors', getActiveDoctorCount);
router.get('/search',searchUsers);
router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id',authorize(["Admin","Super_Admin"]), updateUser);
router.delete('/:id', authorize(["Admin","Super_Admin"]),deleteUser);
router.get('/:id',getUserById);
router.put('/:id/change_role',authorize(["Admin","Super_Admin"]),changeUserRole);


export default router;
