const jwt = require('jsonwebtoken')

const isUserAuthoried = (req, res, next) => {
    
    const token = req.cookies.token

    if(!token){
        return res.status(401).json({
            massage: "Token not Exist, Unauthorized access."
        })
    }

    let decoded = null

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRATE)
    } catch (error) {
        return res.status(401).json({
            massage: `Token is invalied, Unauthoriezed access.: ${error}`
        })        
    }

    req.user = decoded

    next()
}

module.exports = isUserAuthoried