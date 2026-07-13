// const followModel = require('../model/follow.model.js')
const userModel = require('../model/user.model.js')

const userDetails = async (req, res) => {
    const userId = req.user.id

    const readUserDetails = await userModel.findById(userId)

    if(!readUserDetails){
        return res.status(404).json({
            massage: "UserDetails are not available."
        })
    }

    res.status(201).json({
        massage: "User detail are read successfully.",
        readUserDetails
    })
}

const userFollow = async (req, res) => {
    const userId = req.user.id
    const follow = req.params.userId
    const followRequest = req.body

    const isUserFolledItself = userId == follow

    if(isUserFolledItself){
        return res.status(400).json({
            massage: "User can't follow itself."
        })
    }

    const isFollowUserExist = await userModel.findById(follow)

    if(!isFollowUserExist){
        return res.status(404).json ({
            massage: "User you are trying to follow is not exist."
        })
    }

    const isUserAlreadyFolled = await followModel.findOne({
        followedBy: userId,
        followTo: follow
    })

    if(isUserAlreadyFolled){
        return res.status(409).json({
            massage: "User is already followed."
        })
    }

    const followUser = await followModel.create({
        followedBy: userId,
        followTo: follow,
        status: followRequest
    })


    // if(followRequest == 'accepted'){        
    //     const followUser = await followModel.create({
    //         followedBy: userId,
    //         followTo: follow,
    //         status: "Accepted"
    //     })
    // }else if(followRequest == "Rejected"){
    //     return res.status(409).json({
    //         massage: "Request denyed or not accepted."
    //     })
    // }else {
    //     return res.status(201).json({
    //         massage: "Request is pending wait for acception."
    //     })
    // }


    res.status(201).json({
        massage: `User is successfully following to ${follow}`,
        followUser
    })
} 

const userUnfollow = async (req, res) => {
    const userId = req.user.id
    const follow = req.params.userId

    const isUserUnfollowItself = userId == follow

    if(isUserUnfollowItself) {
        return res.status(400).json({
            massage: "User can't unfollow itself"
        })
    }
    
    const isFollowUserExist = await userModel.findById(follow)
 
    if(!isFollowUserExist){
        return res.status(404).json({
            massage: "User you trying to unfollow is not exist."
        })
    }
    
    const isUserAlreadyFollowed = await followModel.findOne({
        followedBy: userId,
        followTo: follow
    })

    if(!isUserAlreadyFollowed){
        return res.status(409).json({
            massage: "User you are trying to unfollow is not followed yet by you."
        })
    }

    const followUser = await followModel.findOneAndDelete({
        followTo: follow
    })

    res.status(201).json({
        massage: `User is successfully unfollowed ${follow}`,
        followUser
    })

}


const updateSavedPlaces = async (req, res) => {
    const userId = req.user.id;
    const { placeType, address } = req.body; // placeType can be 'home', 'work', or 'favorite'

    if (!['home', 'work', 'favorite'].includes(placeType)) {
        return res.status(400).json({ message: "Invalid place type" });
    }

    try {
        const updateField = {};
        updateField[`savedPlaces.${placeType}`] = address;

        const updatedUser = await userModel.findByIdAndUpdate(
            userId,
            { $set: updateField },
            { new: true }
        );

        res.status(200).json({
            message: "Saved place updated successfully",
            savedPlaces: updatedUser.savedPlaces
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to update saved place", error: error.message });
    }
};

const updateProfile = async (req, res) => {
    const userId = req.user.id;
    const { firstName, lastName, phone, address } = req.body;

    try {
        const updateField = {};
        if (firstName !== undefined || lastName !== undefined) {
            updateField.username = `${firstName || ''} ${lastName || ''}`.trim();
        }
        if (phone !== undefined) updateField.phoneNumber = phone;
        if (address !== undefined) updateField.address = address;

        const updatedUser = await userModel.findByIdAndUpdate(
            userId,
            { $set: updateField },
            { new: true }
        );

        res.status(200).json({
            message: "Profile updated successfully",
            user: {
                id: updatedUser._id,
                email: updatedUser.email,
                role: updatedUser.role,
                profile: {
                    firstName: updatedUser.username.split(' ')[0] || '',
                    lastName: updatedUser.username.split(' ').slice(1).join(' ') || '',
                    phone: updatedUser.phoneNumber || '',
                    address: updatedUser.address || ''
                },
                wallet: updatedUser.wallet,
                savedPlaces: updatedUser.savedPlaces
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to update profile", error: error.message });
    }
};

module.exports = { userDetails,  userFollow, userUnfollow, updateSavedPlaces, updateProfile }