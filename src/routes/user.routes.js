import { Router } from "express";
import {logoutUser, registerUser} from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middwlwares.js";
import {loginUser} from "../controllers/user.controllers.js"
import { verifyJWT } from "../middlewares/auth.middelwares.js";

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


router.route("/login").post(loginUser)

router.route("/logout").post(verifyJWT,logoutUser)
export default router;