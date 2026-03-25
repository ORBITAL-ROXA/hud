import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { getPlayerPicturesPath, getTeamLogosPath, getSponsorPath } from "../helpers/index.js";


// Player avatar storage
export const playerPictureStorage = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, getPlayerPicturesPath());
    },
    filename: (req, file, cb) => {
      const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    },
  }),
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});

// Sponsor logo storage
export const sponsorStorage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, getSponsorPath());
    },
    filename: (_req, file, cb) => {
      cb(null, `sponsor${path.extname(file.originalname)}`);
    },
  }),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});

// Team logo storage
export const teamLogoStorage = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, getTeamLogosPath());
    },
    filename: (req, file, cb) => {
      const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    },
  }),
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});
