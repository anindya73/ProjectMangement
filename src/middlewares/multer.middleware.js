import multer from "multer";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, `./public/images`);
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${filename.originalname}`);
  },
});

    export const upload=multer({
        storage,
        limit:{
            fileSize:1*1000*1000
        }
    })
