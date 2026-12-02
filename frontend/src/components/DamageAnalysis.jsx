import React, { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function DamageAnalysis({
  aiResult,
  isAnalyzing,
  aiError,
  onRunAnalysis,
  onClose
}) {
  const [beforeImage, setBeforeImage] = useState(null);
  const [afterImage, setAfterImage] = useState(null);

  const [beforePreview, setBeforePreview] = useState(null);
  const [afterPreview, setAfterPreview] = useState(null);

  const handleBeforeChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setBeforeImage(file);
    setBeforePreview(URL.createObjectURL(file));
  };

  const handleAfterChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setAfterImage(file);
    setAfterPreview(URL.createObjectURL(file));
  };

  const handleAnalyze = () => {
    if (!beforeImage || !afterImage) {
      alert("Please upload both before and after images.");
      return;
    }

    onRunAnalysis(beforeImage, afterImage);
  };

  return (
    <div className="damage-analysis-modal">

      {/* HEADER */}

      <div className="damage-analysis-header">

        <div>
          <h2>🤖 AI Damage Assessment</h2>

          <p>
            Upload before and after disaster images
            to detect damaged areas using AI.
          </p>
        </div>

        <button
          className="close-btn"
          onClick={onClose}
        >
          ✕
        </button>

      </div>


      {/* IMAGE UPLOAD */}

      <div className="damage-upload-grid">

        {/* BEFORE */}

        <div className="damage-upload-card">

          <h3>Before Disaster</h3>

          <label className="damage-upload-box">

            {beforePreview ? (
              <img
                src={beforePreview}
                alt="Before disaster"
              />
            ) : (
              <div className="upload-placeholder">

                <div className="upload-icon">
                  📁
                </div>

                <p>
                  Click to upload
                </p>

                <small>
                  PNG / JPG / JPEG
                </small>

              </div>
            )}

            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleBeforeChange}
            />

          </label>

        </div>


        {/* AFTER */}

        <div className="damage-upload-card">

          <h3>After Disaster</h3>

          <label className="damage-upload-box">

            {afterPreview ? (
              <img
                src={afterPreview}
                alt="After disaster"
              />
            ) : (
              <div className="upload-placeholder">

                <div className="upload-icon">
                  📁
                </div>

                <p>
                  Click to upload
                </p>

                <small>
                  PNG / JPG / JPEG
                </small>

              </div>
            )}

            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleAfterChange}
            />

          </label>

        </div>

      </div>


      {/* ANALYZE BUTTON */}

      <div className="damage-action">

        <button
          className="btn btn-primary damage-analyze-btn"
          onClick={handleAnalyze}
          disabled={isAnalyzing}
        >

          {isAnalyzing
            ? "⏳ AI Analyzing..."
            : "⚡ Analyze Damage"
          }

        </button>

      </div>


      {/* ERROR */}

      {aiError && (

        <div className="damage-error">

          ⚠️ {aiError}

        </div>

      )}


      {/* RESULT */}

      {aiResult && (

        <div className="damage-result">

          <h3>
            📊 AI Damage Assessment Result
          </h3>


          {/* DAMAGE PERCENTAGE */}

          <div className="damage-percentage">

            <span>
              {Number(
                aiResult.percentage_damaged || 0
              ).toFixed(2)}
              %
            </span>

            <p>
              Estimated Damaged Area
            </p>

          </div>


          {/* METRICS */}

          <div className="damage-metrics">

            <div className="damage-metric-card">

              <span>
                Damaged Pixels
              </span>

              <strong>
                {aiResult.damaged_pixels?.toLocaleString() || 0}
              </strong>

            </div>


            <div className="damage-metric-card">

              <span>
                Total Pixels
              </span>

              <strong>
                {aiResult.total_pixels?.toLocaleString() || 0}
              </strong>

            </div>

          </div>


          {/* OVERLAY */}

          {(aiResult.overlay_url || aiResult.overlay_png) && (

            <div className="damage-image-result">

              <h4>
                🔥 AI Damage Overlay
              </h4>

              <img
                src={
                  aiResult.overlay_url
                    ? `${API_URL}${aiResult.overlay_url}?t=${Date.now()}`
                    : `${API_URL}/ai-output/${aiResult.overlay_png}?t=${Date.now()}`
                }
                alt="AI damage overlay"
              />

            </div>

          )}


          {/* MASK */}

          {(aiResult.mask_url || aiResult.mask_png) && (

            <div className="damage-image-result">

              <h4>
                🗺️ Damage Mask
              </h4>

              <img
                src={
                  aiResult.mask_url
                    ? `${API_URL}${aiResult.mask_url}?t=${Date.now()}`
                    : `${API_URL}/ai-output/${aiResult.mask_png}?t=${Date.now()}`
                }
                alt="AI damage mask"
              />

            </div>

          )}

        </div>

      )}

    </div>
  );
}