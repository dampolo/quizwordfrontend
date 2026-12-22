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

const triangleShader = `
  // Canvasbreite, Canvashöhe und Zeit in Sekunden.
  @group(0) @binding(0) var<uniform> frame: vec4f;

  struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) triangleIndex: u32,
}
  
  @vertex fn vertexMain(
    @builtin(vertex_index) index: u32,
    @builtin(instance_index) triangleIndex: u32
      ) -> VertexOutput {
        let corners = array<vec2f, 4>(
          vec2f(-0.25, -0.25), // Dreieck: red
          vec2f( 0.25, -0.25), // Dreieck: Green
          vec2f(-0.25,  0.25), // Dreieck: Blau
          vec2f(-0.40,  0.40)  // Dreieck: Yellow

        );

        let shortestSide = min(frame.x, frame.y);
        let scale = vec2f(shortestSide) / frame.xy;

        let offsets = array<vec3f, 4>(
          vec3f(-0.30, 0, 0.4),  // Dreieck: red
          vec3f(0.10, 0, 0.3),  // Dreieck: Green
          vec3f(0.40, 0, 0.2),  // Dreieck: Blau
          vec3f(0.50, 0, 0.1)   // Dreieck: Yellow

        );

          
        let offset = offsets[triangleIndex];
        var corner = corners[index] * scale * 2.0;
        if (triangleIndex == 0u) {
          corner.x *= cos(frame.z * 1.0);
        }
        if (triangleIndex == 1u) {
            let angle = -frame.z;
            let depth = -corner.x * sin(angle);
            corner = vec2f(corner.x * cos(angle), corner.y) / (1.0 + depth);
        }
        let position = vec4f(corner + offset.xy, offset.z, 1.0);
        return VertexOutput(position, triangleIndex);
      }

      @fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
      let colors = array<vec4f, 4>(
        vec4f(1, 0, 0, 1.0), // Dreieck: red
        vec4f(0, 1, 0, 1.0), // Dreieck: Green
        vec4f(0, 0, 1, 1.0),  // Dreieck: Blau
        vec4f(1.0, 1.0, 0, 1.0)  // Dreieck: Yellow

      );

      return colors[input.triangleIndex];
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
      const shader = device.createShaderModule({ code: triangleShader });
      const pipeline = await device.createRenderPipelineAsync({
        layout: "auto",
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: true,
          depthCompare: "less",
        },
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

      const motionPreference = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      );
      const startedAt = performance.now();
      let depthTexture;
      let animationFrame;

      function requestDraw() {
        if (depthTexture && animationFrame === undefined) {
          animationFrame = requestAnimationFrame(draw);
        }
      }

      function draw(now) {
        animationFrame = undefined;
        frameData[2] = motionPreference.matches ? 0 : (now - startedAt) / 1000;
        device.queue.writeBuffer(frameBuffer, 0, frameData);
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          depthStencilAttachment: {
            view: depthTexture.createView(),
            depthClearValue: 1.0,
            depthLoadOp: "clear",
            depthStoreOp: "discard",
          },
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.8, g: 0.95, b: 0.82, a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });

        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.draw(3, 4);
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

        depthTexture?.destroy();
        depthTexture = device.createTexture({
          size: [canvas.width, canvas.height],
          format: "depth24plus",
          usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
        requestDraw();
      });

      stopDrawing = () => {
        if (animationFrame !== undefined) {
          cancelAnimationFrame(animationFrame);
          animationFrame = undefined;
        }
        resizeObserver.disconnect();
        motionPreference.removeEventListener("change", requestDraw);
        depthTexture?.destroy();
        depthTexture = undefined;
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
