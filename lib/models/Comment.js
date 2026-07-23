import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
  message: { type: String, required: true, maxlength: 2000, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

commentSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    if (ret._id) {
      ret.id = ret._id.toString();
      delete ret._id;
    }
    return ret;
  },
});

commentSchema.index({ ticketId: 1, createdAt: 1 });

export default mongoose.models.Comment || mongoose.model('Comment', commentSchema);
