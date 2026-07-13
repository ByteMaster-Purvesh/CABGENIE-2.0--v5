const userModel = require('../model/user.model.js')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const redisService = require('../services/redisService')

const authSingin = async (req, res) => {
    const {username, email, password, role, phoneNumber, profileIMG, vehicleType, vehicleNumber} = req.body


    /*
    /* Verifing wether the user is already exist or not?
    */



    const isUseralreadyexist = await userModel.findOne({
        $or:[
            {email: email},
            {username: username}
        ]
    })

    if(isUseralreadyexist){
        return res.status(409).json({
            massage: `User already exist with same ${email == email ? "Email " : "Username"}`
        })
    }

    

    /*
    /* Hashing the passwor for better security purpose
    */ 



    const hashPassword = await bcrypt.hash(password, 10)


    /*
    /* Creating nad signin the user by adding it Original data into Database 
    */  



    const singinUser = await userModel.create({
        username,
        email,
        password: hashPassword,
        role,
        phoneNumber,
        profileIMG,
        vehicleType,
        vehicleNumber
    })


    
    
    /*
    /* Creating Token and adding into Cookie for futher session login 
    */



    const token = jwt.sign({
        id: singinUser._id
    },process.env.JWT_SECRATE, {expiresIn: '1D'})

    // Save session in Redis
    await redisService.saveUserSession(singinUser._id.toString(), token)

    res.cookie("token", token)


    /*
    /* Final respose to clint
    */



    res.status(201).json({
        massage: 'User Created!',
        token: token,
        user: {
            id: singinUser._id,
            email: email,
            role: singinUser.role,
            profile: {
                firstName: singinUser.username.split(' ')[0] || '',
                lastName: singinUser.username.split(' ').slice(1).join(' ') || '',
                phone: singinUser.phoneNumber || '',
                address: singinUser.address || ''
            },
            wallet: singinUser.wallet || {
                balance: 0
            },
            savedPlaces: singinUser.savedPlaces
        }
    })
}

const authLogin = async (req, res) => {
    const {username, email, password} = req.body

    const user = await userModel.findOne({
        $or: [
            {email: email},
            {username: username}
        ]
    })

    if(!user){
        return res.status(404).json({
            massage: "User Not Exist! Please Register or Sign In yourself first."
        })
    }


    // It is used to compair the user provided password (at Login time) and password that are saved in datadabe (at Registration time)
    const reverseHashing = await bcrypt.compare(password, user.password) 

    if(!password === reverseHashing){
        return res.status(401).json({
            massage: "Password is not matching! or Invalid creadential!"
        })
    }

    const token = jwt.sign({
        id: user._id
    },process.env.JWT_SECRATE, { expiresIn: '1D' })

    // Save session in Redis
    await redisService.saveUserSession(user._id.toString(), token)

    res.cookie("token", token)

    res.status(200).json({
        massage: "User Is Login Successefully!",
        token: token,
        user: {
            id: user._id,
            email: user.email,
            role: user.role,
            profile: {
                firstName: user.username.split(' ')[0] || '',
                lastName: user.username.split(' ').slice(1).join(' ') || '',
                phone: user.phoneNumber || '',
                address: user.address || ''
            },
            wallet: user.wallet || {
                balance: 0
            },
            savedPlaces: user.savedPlaces
        }
    })
}

const authGoogle = async (req, res) => {
    const { credential, role } = req.body
    let dbRole = role || 'passenger'
    
    // Map provider to driver in MongoDB schema
    if (dbRole === 'provider') {
        dbRole = 'driver'
    }

    try {
        if (!credential) {
            return res.status(400).json({
                massage: "Google credential token is required."
            })
        }

        // Verify the ID token using Google's tokeninfo API
        const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`)
        if (!response.ok) {
            return res.status(401).json({
                massage: "Invalid Google credential token."
            })
        }

        const payload = await response.json()

        // Verify the audience matches our client ID
        if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
            return res.status(401).json({
                massage: "Google client ID mismatch."
            })
        }

        const { email, name, picture } = payload

        // Find or create user
        let user = await userModel.findOne({ email })

        if (!user) {
            // Generate a secure random password for database validation requirement
            const randomPassword = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
            const hashPassword = await bcrypt.hash(randomPassword, 10)

            // Split name if needed or use full name as username
            let baseUsername = name || email.split('@')[0]
            
            // Check if username already exists, if so append unique random chars
            let existingUsername = await userModel.findOne({ username: baseUsername })
            if (existingUsername) {
                baseUsername = `${baseUsername}_${Math.random().toString(36).substring(2, 6)}`
            }

            user = await userModel.create({
                username: baseUsername,
                email: email,
                password: hashPassword,
                role: dbRole,
                profileIMG: picture || 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png',
                phoneNumber: ''
            })
        }

        // Generate JWT token
        const token = jwt.sign({
            id: user._id
        }, process.env.JWT_SECRATE, { expiresIn: '1D' })

        // Save session in Redis
        await redisService.saveUserSession(user._id.toString(), token)

        res.cookie("token", token)

        res.status(200).json({
            massage: "User authenticated successfully via Google!",
            token: token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role === 'driver' ? 'provider' : user.role, // Map back to frontend standard
                profile: {
                    firstName: user.username.split(' ')[0] || '',
                    lastName: user.username.split(' ').slice(1).join(' ') || '',
                    phone: user.phoneNumber || '',
                    address: user.address || ''
                },
                wallet: user.wallet || {
                    balance: 0
                },
                savedPlaces: user.savedPlaces
            }
        })
    } catch (error) {
        console.error("Google OAuth error:", error)
        res.status(500).json({
            massage: "Internal Server Error during Google Auth."
        })
    }
}

module.exports = {authSingin, authLogin, authGoogle}