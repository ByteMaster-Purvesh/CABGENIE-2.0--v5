const express = require('express')
const userRouter = express.Router()

const userController = require('../controller/user.controller.js')
const isUserAuthoried = require('../middleware/auth.middleware.js')

userRouter.post('/userDetails', isUserAuthoried, userController.userDetails)

userRouter.post('/follow/:userId', isUserAuthoried, userController.userFollow)

userRouter.post('/unfollow/:userId', isUserAuthoried, userController.userUnfollow)

userRouter.post('/saved-places', isUserAuthoried, userController.updateSavedPlaces)

userRouter.put('/profile', isUserAuthoried, userController.updateProfile)

module.exports = userRouter