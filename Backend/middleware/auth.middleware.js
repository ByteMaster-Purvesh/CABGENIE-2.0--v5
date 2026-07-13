const jwt = require('jsonwebtoken')

const isUserAuthoried = (req, res, next) => {
    let token = req.cookies?.token;
    
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
        token = req.headers.authorization.split(' ')[1];
    }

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