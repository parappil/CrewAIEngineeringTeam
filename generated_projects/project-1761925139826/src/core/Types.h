#ifndef TYPES_H
#define TYPES_H

#include <vector>
#include <simd/simd.h>

// Data Structures
struct Vertex {
    float position[3];
    float normal[3];
    float uv[2];
};

struct Mesh {
    std::vector<Vertex> vertices;
    std::vector<unsigned int> indices;
};

struct Object {
    Mesh* mesh;
    simd::float4x4 modelMatrix; // Use simd::float4x4
};

#endif // TYPES_H
