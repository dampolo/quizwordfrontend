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
  @group(0) @binding(0) var<uniform> canvasSize: vec2f;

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

        let shortestSide = min(canvasSize.x, canvasSize.y);
        let scale = vec2f(shortestSide) / canvasSize;

        let offsets = array<vec3f, 4>(
          vec3f(0.05, 0, 0.4),  // Dreieck: red
          vec3f(0.10, 0, 0.3),  // Dreieck: Green
          vec3f(0.15, 0, 0.2),  // Dreieck: Blau
          vec3f(0.20, 0, 0.1)   // Dreieck: Yellow

        );

          
        let offset = offsets[triangleIndex];
        let xy = corners[index] * scale * 2.0 + offset.xy;
        let position = vec4f(xy, offset.z, 1.0);
        return VertexOutput(position, triangleIndex);
      }

      @fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
      let colors = array<vec4f, 4>(
        vec4f(1, 0, 0, 1.0), // Dreieck: red
        vec4f(0, 1, 0.95, 1.0), // Dreieck: Green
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

      const canvasSize = new Float32Array(2);
      const sizeBuffer = device.createBuffer({
        size: canvasSize.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: sizeBuffer } }],
      });

      let depthTexture;

      function draw() {
        depthTexture?.destroy();
        depthTexture = device.createTexture({
          size: [canvas.width, canvas.height],
          format: "depth24plus",
          usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
        device.queue.writeBuffer(sizeBuffer, 0, canvasSize);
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
      }

      const resizeObserver = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        const pixelRatio = Math.min(
          window.devicePixelRatio,
          device.limits.maxTextureDimension2D / Math.max(width, height, 1),
        );
        canvas.width = Math.max(1, Math.round(width * pixelRatio));
        canvas.height = Math.max(1, Math.round(height * pixelRatio));
        canvasSize[0] = canvas.width;
        canvasSize[1] = canvas.height;
        draw();
      });

      stopDrawing = () => resizeObserver.disconnect();

      device.lost.then(stopDrawing);
      resizeObserver.observe(canvas);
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
