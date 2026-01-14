import { Router } from "express";
import {RoleController} from "../controllers/roleController";

const router = Router();


router.get('/',new RoleController().getRoles);



export default router ;