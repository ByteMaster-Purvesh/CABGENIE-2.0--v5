const express = require('express')
const authController = require('../controller/auth.controller.js')
const authRouter = express.Router()

authRouter.post('/signin', authController.authSingin)
authRouter.post('/login', authController.authLogin)
authRouter.post('/google', authController.authGoogle)

module.exports = authRouter
