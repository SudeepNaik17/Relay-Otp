import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      default: null,
    },
    googleId: {
      type: String,
      unique: true,
      partialFilterExpression: { googleId: { $type: 'string' } },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);
userSchema.pre("save",async function (){
    if(!this.isModified("passwordHash")) return;
    this.passwordHash=await bcrypt.hash(this.passwordHash,12);
});
userSchema.methods.comparePassword= async function(password){
    return bcrypt.compare(password,this.passwordHash);
}
export default mongoose.model('User', userSchema);