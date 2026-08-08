const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const { uploadDocuments, analyzeProject, updateItem, deleteItem } = require("../controllers/documentController");

router.post("/:id/documents", upload.array("documents", 3), uploadDocuments);
router.post("/:id/analyze", analyzeProject);
router.patch("/items/:itemId", updateItem);
router.delete("/items/:itemId", deleteItem);

module.exports = router;
