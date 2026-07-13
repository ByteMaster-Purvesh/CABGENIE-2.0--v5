const express = require('express')
const userRouter = express.Router()

const userController = require('../controller/user.controller.js')
const isUserAuthoried = require('../middleware/auth.middleware.js')

userRouter.post('/userDetails', isUserAuthoried, userController.userDetails)

userRouter.post('/follow/:userId', isUserAuthoried, userController.userFollow)

userRouter.post('/unfollow/:userId', isUserAuthoried, userController.userUnfollow)

module.exports = userRouter