const express = require("express");
const router = express.Router();
const {
  createProject,
  getProject,
  listProjects,
  getProjectItems,
  saveProjectSummary,
  getProjectSummary,
} = require("../controllers/projectController");

router.post("/", createProject);
router.get("/", listProjects);
router.get("/:id", getProject);
router.get("/:id/items", getProjectItems);
router.post("/:id/save", saveProjectSummary);
router.get("/:id/summary", getProjectSummary);

module.exports = router;
