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
        var corner = corners[index] * 2.0;
        if (triangleIndex == 0u || triangleIndex == 1u) {
          let angle = select(frame.z, -frame.z, triangleIndex == 0u);
          let depth = -corner.x * sin(angle);
          corner = vec2f(corner.x * cos(angle), corner.y) / (1.0 + depth * 0.75);
        }
        let position = vec4f(corner * scale + offset.xy, offset.z, 1.0);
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