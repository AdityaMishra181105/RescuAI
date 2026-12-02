const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");

const {
  computeRescueRoute,
  ROAD_NODES,
  ROAD_EDGES,
  isEdgeBlocked
} = require("./routing_engine");

const app = express();


const PORT = process.env.PORT || 5000;

// --------------------------------------------------
// PATHS
// --------------------------------------------------

const ROOT_DIR = path.join(__dirname, "..");

const AI_SERVICE_DIR = path.join(
  ROOT_DIR,
  "ai-service"
);

const UPLOAD_DIR = path.join(
  AI_SERVICE_DIR,
  "uploads"
);

function resolvePythonExecutable() {
  if (process.env.PYTHON_EXE) {
    return process.env.PYTHON_EXE;
  }

  const candidates = [
    path.join(AI_SERVICE_DIR, ".venv", "Scripts", "python.exe"),
    path.join(AI_SERVICE_DIR, ".venv", "bin", "python")
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return process.platform === "win32" ? "python" : "python3";
}

const PYTHON_EXE = resolvePythonExecutable();

const PYTHON_SCRIPT = path.join(
  AI_SERVICE_DIR,
  "detect_damage.py"
);

const RESULT_JSON = path.join(
  AI_SERVICE_DIR,
  "damage_result.json"
);

const DAMAGE_MASK = path.join(
  AI_SERVICE_DIR,
  "damage_mask.png"
);

const DAMAGE_OVERLAY = path.join(
  AI_SERVICE_DIR,
  "damage_overlay.png"
);


// --------------------------------------------------
// CREATE UPLOAD DIRECTORY
// --------------------------------------------------

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, {
    recursive: true
  });
}


// --------------------------------------------------
// MIDDLEWARE
// --------------------------------------------------

app.use(cors());

app.use(express.json());

app.use(express.urlencoded({
  extended: true
}));


// --------------------------------------------------
// SERVE AI OUTPUT FILES
// --------------------------------------------------

app.use(
  "/ai-output",
  express.static(AI_SERVICE_DIR)
);


// --------------------------------------------------
// MULTER CONFIGURATION
// --------------------------------------------------

const storage = multer.diskStorage({

  destination: function (req, file, cb) {

    cb(null, UPLOAD_DIR);

  },

  filename: function (req, file, cb) {

    const timestamp = Date.now();

    const safeName =
      file.originalname.replace(
        /[^a-zA-Z0-9.-]/g,
        "_"
      );

    cb(
      null,
      `${timestamp}-${safeName}`
    );

  }

});


const upload = multer({

  storage: storage,

  limits: {
    fileSize: 20 * 1024 * 1024
  },

  fileFilter: function (req, file, cb) {

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {

      cb(null, true);

    } else {

      cb(
        new Error(
          "Only JPG, JPEG, PNG and WEBP images are allowed."
        )
      );

    }

  }

});


// --------------------------------------------------
// HOME ROUTE
// --------------------------------------------------

app.get("/", (req, res) => {

  res.json({

    project: "RescuAI",

    status: "Backend running",

    service: "Geospatial Damage Assessment Engine",

    endpoints: {

      health: "/api/health",

      analyze: "POST /api/analyze"

    }

  });

});


// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

function isPythonConfigured() {
  if (PYTHON_EXE.includes(path.sep) || PYTHON_EXE.includes("/")) {
    return fs.existsSync(PYTHON_EXE);
  }
  return Boolean(PYTHON_EXE);
}

app.get("/api/health", (req, res) => {

  res.json({

    status: "ok",

    message: "RescuAI backend is running",

    pythonExecutable: PYTHON_EXE,

    pythonExists: isPythonConfigured(),

    aiScriptExists: fs.existsSync(PYTHON_SCRIPT)

  });

});


// --------------------------------------------------
// DAMAGE ANALYSIS API
// --------------------------------------------------

app.post(
  ["/api/analyze", "/api/ai/analyze"],

  upload.fields([
    {
      name: "before",
      maxCount: 1
    },

    {
      name: "after",
      maxCount: 1
    }
  ]),

  async (req, res) => {

    try {

      console.log("\n=================================");
      console.log("RescuAI Damage Analysis Request");
      console.log("=================================");


      // ------------------------------------------
      // CHECK FILES
      // ------------------------------------------

      if (
        !req.files ||
        !req.files.before ||
        !req.files.after
      ) {

        return res.status(400).json({

          status: "error",

          message:
            "Both before and after images are required."

        });

      }


      const beforeFile =
        req.files.before[0];

      const afterFile =
        req.files.after[0];


      console.log(
        "Before:",
        beforeFile.path
      );

      console.log(
        "After:",
        afterFile.path
      );


      // ------------------------------------------
      // CHECK PYTHON ENVIRONMENT
      // ------------------------------------------

      if (!isPythonConfigured()) {

        return res.status(500).json({

          status: "error",

          message:
            "Python virtual environment not found.",

          expectedPython:
            PYTHON_EXE

        });

      }


      if (!fs.existsSync(PYTHON_SCRIPT)) {

        return res.status(500).json({

          status: "error",

          message:
            "detect_damage.py not found.",

          expectedScript:
            PYTHON_SCRIPT

        });

      }


      // ------------------------------------------
      // RUN PYTHON AI
      // ------------------------------------------

      console.log(
        "\n[AI] Starting damage detection..."
      );


      const pythonArgs = [

        PYTHON_SCRIPT,

        "--before",
        beforeFile.path,

        "--after",
        afterFile.path

      ];


      execFile(
        PYTHON_EXE,
        pythonArgs,

        {
          cwd: AI_SERVICE_DIR,

          maxBuffer: 10 * 1024 * 1024

        },

        (error, stdout, stderr) => {

          console.log(
            "\n[AI OUTPUT]\n",
            stdout
          );


          if (stderr) {

            console.log(
              "\n[AI STDERR]\n",
              stderr
            );

          }


          // ----------------------------------
          // PYTHON ERROR
          // ----------------------------------

          if (error) {

            console.error(
              "[AI ERROR]",
              error
            );

            return res.status(500).json({

              status: "error",

              message:
                "AI damage analysis failed.",

              error:
                error.message,

              stderr:
                stderr

            });

          }


          // ----------------------------------
          // READ RESULT JSON
          // ----------------------------------

          if (
            !fs.existsSync(
              RESULT_JSON
            )
          ) {

            return res.status(500).json({

              status: "error",

              message:
                "AI completed but result JSON was not created."

            });

          }


          try {

            const rawResult =
              fs.readFileSync(
                RESULT_JSON,
                "utf8"
              );


            const result =
              JSON.parse(
                rawResult
              );


            // ----------------------------------
            // ADD API URLS
            // ----------------------------------

            result.mask_url =
              `/ai-output/${path.basename(DAMAGE_MASK)}`;

            result.overlay_url =
              `/ai-output/${path.basename(DAMAGE_OVERLAY)}`;


            result.before_uploaded =
              `/ai-output/uploads/${path.basename(beforeFile.path)}`;

            result.after_uploaded =
              `/ai-output/uploads/${path.basename(afterFile.path)}`;


            console.log(
              "\n[AI RESULT]",
              result
            );


            return res.json(result);


          } catch (parseError) {

            console.error(
              "JSON parse error:",
              parseError
            );


            return res.status(500).json({

              status: "error",

              message:
                "Could not parse AI result.",

              error:
                parseError.message

            });

          }

        }

      );

    } catch (error) {

      console.error(
        "Server error:",
        error
      );


      return res.status(500).json({

        status: "error",

        message:
          "Internal server error.",

        error:
          error.message

      });

    }

  }

);


// --------------------------------------------------
// ROUTING API
// --------------------------------------------------

app.post("/api/route", (req, res) => {
  try {
    const {
      start_node,
      target_node,
      damage_points
    } = req.body;

    const routeResult = computeRescueRoute(
      start_node || "base_station",
      target_node || "victim_site",
      damage_points || []
    );

    res.json(routeResult);
  } catch (error) {
    console.error(
      "Routing error:",
      error
    );

    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});


// --------------------------------------------------
// ERROR HANDLER
// --------------------------------------------------

app.use(
  (error, req, res, next) => {
    console.error(
      "Express error:",
      error
    );

    res.status(400).json({
      status: "error",
      message:
        error.message
    });
  }
);


// --------------------------------------------------
// TEST BLOCKING ENDPOINT (DEBUGGING)
// --------------------------------------------------

app.post("/api/test-blocking", (req, res) => {
  try {
    const { damage_points = [] } = req.body;

    const results = ROAD_EDGES.map(edge => ({
      id: edge.id,
      name: edge.name,
      is_blocked: isEdgeBlocked(
        edge,
        damage_points,
        ROAD_NODES
      )
    }));

    res.json({
      damage_points,
      blocked_roads: results.filter(
        road => road.is_blocked
      ),
      all_roads: results
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});


// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
  console.log(
    `🚑 Rescue routing backend running on http://localhost:${PORT}`
  );
});