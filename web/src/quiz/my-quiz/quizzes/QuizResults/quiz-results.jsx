import {
  useLocation,
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import styles from "./quiz-results.module.scss";
import BackButton from "../../../../components/BackButton/BackButton";
import { useEffect, useRef } from "react";

const floatingDotShader = `
  // Canvasbreite, Canvashöhe, Zeit in Sekunden und Pixelverhältnis.
  @group(0) @binding(0) var<uniform> frame: vec4f;

  @vertex fn vertexMain(@builtin(vertex_index) index: u32)
    -> @builtin(position) vec4f {
    let corners = array<vec2f, 3>(
      vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 1)
    );
    return vec4f(corners[index], 0, 1);
  }

  @fragment fn fragmentMain(@builtin(position) pixel: vec4f)
    -> @location(0) vec4f {
    let canvasCenter = frame.xy * 0.5;
    let verticalOffset = sin(frame.z * 2.0) * frame.y * 0.12;
    let dotCenter = canvasCenter + vec2f(0.0, verticalOffset);

    if (distance(pixel.xy, dotCenter) <= 10.0 * frame.w) {
      return vec4f(1.0, 0.0, 0.0, 1.0);
    }

    let offset = abs(pixel.xy - canvasCenter);
    let halfSize = vec2f(90.0, 45.0) * frame.w;

    if (offset.x > halfSize.x || offset.y > halfSize.y) {
      discard;
    }

    return vec4f(0.58, 0.73, 0.97, 1.0);
  }
`;

function QuizResults() {
  const { id } = useParams();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirect = searchParams.get("redirect") === "true";
  const language = searchParams.get("language");

  const canvasRef = useRef(null);

  function repead() {
    if (redirect) {
      // Multichoice
      navigate(`/my-quiz/${id}/multiple-choice-quiz?language=${language}`);
    } else {
      navigate(`/my-quiz/${id}/play-quiz`);
    }
  }

  const details = state?.results || [];

  useEffect(() => {
    const canvas = canvasRef.current;
    const gpu = navigator.gpu;
    const context = canvas?.getContext("webgpu");

    if (!gpu || !context) {
      console.warn("WebGPU ist in diesem Browser nicht verfügbar.");
      return;
    }

    let cancelled = false;
    let device;
    let stopDrawing;

    async function paint() {
      const adapter = await gpu.requestAdapter();
      if (cancelled) return;
      if (!adapter) throw new Error("Kein WebGPU-Adapter verfügbar.");

      const gpuDevice = await adapter.requestDevice();
      if (cancelled) {
        gpuDevice.destroy();
        return;
      }
      device = gpuDevice;

      const format = gpu.getPreferredCanvasFormat();
      const shader = device.createShaderModule({ code: floatingDotShader });
      const pipeline = await device.createRenderPipelineAsync({
        layout: "auto",
        vertex: { module: shader, entryPoint: "vertexMain" },
        fragment: {
          module: shader,
          entryPoint: "fragmentMain",
          targets: [{ format }],
        },
      });
      if (cancelled) return;

      context.configure({ device, format });

      const frameData = new Float32Array(4);
      const frameBuffer = device.createBuffer({
        size: frameData.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: frameBuffer } }],
      });

      const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
      const startedAt = performance.now();
      let animationFrame = 0;

      function requestDraw() {
        if (!animationFrame) animationFrame = requestAnimationFrame(draw);
      }

      function draw(now) {
        animationFrame = 0;
        frameData[2] = motionPreference.matches ? 0 : (now - startedAt) / 1000;
        device.queue.writeBuffer(frameBuffer, 0, frameData);

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.80, g: 0.95, b: 0.82, a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });

        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);

        if (!motionPreference.matches) requestDraw();
      }

      const resizeObserver = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        const pixelRatio = Math.min(
          window.devicePixelRatio,
          device.limits.maxTextureDimension2D / Math.max(width, height, 1),
        );
        canvas.width = Math.max(1, Math.round(width * pixelRatio));
        canvas.height = Math.max(1, Math.round(height * pixelRatio));
        frameData[0] = canvas.width;
        frameData[1] = canvas.height;
        frameData[3] = pixelRatio;
        requestDraw();
      });

      stopDrawing = () => {
        cancelAnimationFrame(animationFrame);
        resizeObserver.disconnect();
        motionPreference.removeEventListener("change", requestDraw);
      };

      device.lost.then(stopDrawing);
      resizeObserver.observe(canvas);
      motionPreference.addEventListener("change", requestDraw);
    }

    paint().catch((error) => {
      if (!cancelled) console.error(error);
    });

    return () => {
      cancelled = true;
      stopDrawing?.();
      if (device) {
        context.unconfigure();
        device.destroy();
      }
    };
  }, []);

  return (
    <section className={styles["results"]}>
      <BackButton to={`/my-quiz/${id}/all-quiz-words/`} />
      <div className={styles["vocabulary-card"]}>
        <div className={styles["card-header"]}>
          <h3>Deine Ergebnise</h3>
          <span className={styles["badge"]}>{details.length} Wörter</span>
        </div>

        {/* CANVAS */}

        <div className={styles["word-cloud"]}>
          <canvas
            ref={canvasRef}
            className={styles["word-cloud-canvas"]}
            aria-hidden="true"
          />

          <div className={styles["word-cloud-words"]}>
            {details.map((item) => (
              <button key={item.word_id} type="button">
                {item.is_correct ? "✓" : "✕"} {item.source_word}
              </button>
            ))}
          </div>
        </div>

        {/* CANVAS */}

        <div className={styles["table"]}>
          {details.map((item) => (
            <div
              key={item.word_id}
              className={`${styles["table-row"]} ${!item.is_correct ? styles["wrong"] : ""}`}
            >
              <div className={styles["status"]}>
                <span
                  className={`${styles["icon"]} ${item.is_correct ? styles["success"] : styles["error"]}`}
                >
                  {item.is_correct ? "✓" : "✕"}
                </span>
              </div>

              <div className={styles["column"]}>
                <span className={styles["label"]}>Wort</span>
                <h4>{item.source_word}</h4>
              </div>

              <div className={styles["column"]}>
                <span className={styles["label"]}>Antwort</span>
                <p className={!item.is_correct ? styles["incorrect"] : ""}>
                  {item.user_answer}
                </p>
              </div>

              <div className={styles["column"]}>
                <span className={styles["label"]}>Richtig</span>
                <p className={styles["correct"]}>{item.correct_answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={styles["action-buttons"]}>
        <Link
          className={`main-quiz-button-cancel ${styles["cancel-btn"]}`}
          to={`/my-quiz/${id}/all-quiz-words/`}
        >
          Zurück
        </Link>
        <Link
          className={`main-quiz-button ${styles["save-btn"]}`}
          onClick={repead}
        >
          Wiederholen
        </Link>
      </div>
    </section>
  );
}

export default QuizResults;
