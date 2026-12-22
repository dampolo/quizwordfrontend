  // Canvasbreite und Canvashöhe.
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
          vec2f(-0.25, -0.25), // Triangle: red
          vec2f( 0.25, -0.25), // Triangle: Green
          vec2f(-0.25,  0.25), // Triangle: Blau
          vec2f(-0.40,  0.40)  // Triangle: Yellow

        );

        let shortestSide = min(canvasSize.x, canvasSize.y);
        let scale = vec2f(shortestSide) / canvasSize;

        let offsets = array<vec3f, 4>(
          vec3f(-0.30, 0, 0.4),  // Triangle: red
          vec3f(0.10, 0, 0.3),  // Triangle: Green
          vec3f(0.40, 0, 0.2),  // Triangle: Blau
          vec3f(0.50, 0, 0.1)   // Triangle: Yellow

        );

          
        let offset = offsets[triangleIndex];
        let corner = corners[index] * 2.0;
        let position = vec4f(corner * scale + offset.xy, offset.z, 1.0);
        return VertexOutput(position, triangleIndex);
      }

      @fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
      let colors = array<vec4f, 4>(
        vec4f(1, 0, 0, 1.0), // Triangle: red
        vec4f(0, 1, 0, 1.0), // Triangle: Green
        vec4f(0, 0, 1, 1.0),  // Triangle: Blau
        vec4f(1.0, 1.0, 0, 1.0)  // Triangle: Yellow

      );

      return colors[input.triangleIndex];
}
