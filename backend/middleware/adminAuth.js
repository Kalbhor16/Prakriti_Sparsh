import jwt from 'jsonwebtoken';

const adminAuth=async(req,res,next)=>{
    const { token } = req.cookies || {}
    if (!token) {
        return res.status(401).json({ message: "Admin authentication required. Please log in." })
    }
    if (!process.env.JWT_SECRET || !process.env.ADMIN_EMAIL) {
        console.error("Admin authentication is not configured")
        return res.status(500).json({ message: "Admin authentication is not configured on the server." })
    }

    let verifyToken
    try {
        verifyToken = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
        return res.status(401).json({ message: "Admin session expired or invalid. Please log in again." })
    }

    if (typeof verifyToken.email !== "string" ||
        verifyToken.email.toLowerCase() !== process.env.ADMIN_EMAIL.toLowerCase()) {
        return res.status(403).json({ message: "Admin access is required." })
    }

    req.adminEmail = verifyToken.email
    next()
}
export default adminAuth