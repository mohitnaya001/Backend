import { Router } from "express";
import {registerUser} from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middwlwares.js";

const router = Router();

router.route("/register").post(
    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }
    ]),

    // Debugging middleware
    (req, res, next) => {
        console.log("BODY:", req.body);
        console.log("FILES:", req.files);
        next();
    },

    registerUser
);

export default router;