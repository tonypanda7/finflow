"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signIn = exports.register = void 0;
const authService_1 = require("../services/authService");
const jwt_1 = require("../utils/jwt");
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: "All Fields are Required!" });
        }
        const user = await (0, authService_1.findUserByEmail)(email);
        if (user) {
            return res.status(400).json({ message: "User already exists!" });
        }
        const newUser = await (0, authService_1.createUser)(name, email, password);
        const token = (0, jwt_1.generateToken)(newUser.id);
        return res.status(200).json({ message: 'User created sucessfully!',
            token,
            user: { id: newUser.id, name: newUser.name, email: newUser.email }
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({ message: 'server error' });
    }
};
exports.register = register;
const signIn = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Password and Email Required" });
        }
        const user = await (0, authService_1.findUserByEmail)(email);
        if (!user) {
            return res.status(401).json({ message: "Invaild Credentials!" });
        }
        const passwordCheck = await (0, authService_1.verifyPassword)(password, user.password);
        if (!passwordCheck) {
            return res.status(401).json({ message: "Invaild Credentials!" });
        }
        const token = (0, jwt_1.generateToken)(user.id);
        return res.status(200).json({ message: 'SignIn sucessfully!',
            token,
            user: { id: user.id, name: user.name, email: user.email }
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Server Error" });
    }
};
exports.signIn = signIn;
//# sourceMappingURL=authController.js.map