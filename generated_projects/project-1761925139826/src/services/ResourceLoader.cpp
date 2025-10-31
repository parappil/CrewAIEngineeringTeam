#include "ResourceLoader.h"
#include <iostream>
#include <fstream>
#include <sstream>
#include <stdexcept>
#include <cstdio>

// Forward declaration for logMessage (defined in main.cpp)
void logMessage(const std::string& message);

Mesh* ResourceLoader::loadOBJ(const std::string& filePath) {
    std::ifstream file(filePath);
    if (!file.is_open()) {
        logMessage("Error: Could not open file " + filePath);
        throw std::runtime_error("Could not open file: " + filePath);
    }

    Mesh* mesh = new Mesh;
    std::vector<simd::float3> positions;
    std::vector<simd::float3> normals;
    std::vector<simd::float2> uvs;

    std::string line;
    while (std::getline(file, line)) {
        std::stringstream ss(line);
        std::string token;
        ss >> token;

        if (token == "v") {
            float x, y, z;
            ss >> x >> y >> z;
            positions.push_back(simd::float3{x, y, z});
        } else if (token == "vn") {
            float x, y, z;
            ss >> x >> y >> z;
            normals.push_back(simd::float3{x, y, z});
        } else if (token == "vt") {
            float u, v;
            ss >> u >> v;
            uvs.push_back(simd::float2{u, v});
        } else if (token == "f") {
            std::string faceData;
            for (int i = 0; i < 3; ++i) {
                ss >> faceData;
                unsigned int positionIndex = 0, normalIndex = 0, uvIndex = 0;
                if (sscanf(faceData.c_str(), "%d/%d/%d", &positionIndex, &uvIndex, &normalIndex) == 3) {
                    // v/vt/vn format
                    positionIndex--;
                    normalIndex--;
                    uvIndex--;

                    Vertex vertex;
                    vertex.position[0] = positions[positionIndex].x;
                    vertex.position[1] = positions[positionIndex].y;
                    vertex.position[2] = positions[positionIndex].z;
                    vertex.normal[0] = normals[normalIndex].x;
                    vertex.normal[1] = normals[normalIndex].y;
                    vertex.normal[2] = normals[normalIndex].z;
                    vertex.uv[0] = uvs[uvIndex].x;
                    vertex.uv[1] = uvs[uvIndex].y;

                    mesh->vertices.push_back(vertex);
                    mesh->indices.push_back(mesh->vertices.size() - 1);

                } else if (sscanf(faceData.c_str(), "%d//%d", &positionIndex, &normalIndex) == 2) {
                    // v//vn format
                    positionIndex--;
                    normalIndex--;

                    Vertex vertex;
                    vertex.position[0] = positions[positionIndex].x;
                    vertex.position[1] = positions[positionIndex].y;
                    vertex.position[2] = positions[positionIndex].z;
                    vertex.normal[0] = normals[normalIndex].x;
                    vertex.normal[1] = normals[normalIndex].y;
                    vertex.normal[2] = normals[normalIndex].z;
                    vertex.uv[0] = 0.0f; // Default
                    vertex.uv[1] = 0.0f; // Default

                    mesh->vertices.push_back(vertex);
                    mesh->indices.push_back(mesh->vertices.size() - 1);

                } else if (sscanf(faceData.c_str(), "%d/%d", &positionIndex, &uvIndex) == 2) {
                    // v/vt format
                    positionIndex--;
                    uvIndex--;

                    Vertex vertex;
                    vertex.position[0] = positions[positionIndex].x;
                    vertex.position[1] = positions[positionIndex].y;
                    vertex.position[2] = positions[positionIndex].z;
                    vertex.normal[0] = 0.0f; // Default
                    vertex.normal[1] = 0.0f; // Default
                    vertex.normal[2] = 0.0f; // Default
                    vertex.uv[0] = uvs[uvIndex].x;
                    vertex.uv[1] = uvs[uvIndex].y;

                    mesh->vertices.push_back(vertex);
                    mesh->indices.push_back(mesh->vertices.size() - 1);
                }
                else if (sscanf(faceData.c_str(), "%d", &positionIndex) == 1) {
                    // v format
                    positionIndex--;

                    Vertex vertex;
                    vertex.position[0] = positions[positionIndex].x;
                    vertex.position[1] = positions[positionIndex].y;
                    vertex.position[2] = positions[positionIndex].z;
                    vertex.normal[0] = 0.0f; // Default
                    vertex.normal[1] = 0.0f; // Default
                    vertex.normal[2] = 0.0f; // Default
                    vertex.uv[0] = 0.0f; // Default
                    vertex.uv[1] = 0.0f; // Default

                    mesh->vertices.push_back(vertex);
                    mesh->indices.push_back(mesh->vertices.size() - 1);
                }
            }
        }
    }

    if (mesh->vertices.empty() || mesh->indices.empty()) {
        logMessage("Error: Could not load mesh data from " + filePath);
        delete mesh;
        return nullptr;
    }

    logMessage("Successfully loaded mesh from " + filePath);
    return mesh;
}
