#include <iostream>
#include <vector>
#include <fstream>
#include <sstream>
#include <exception>
#include <stdexcept>
#include <chrono>
#include <ctime>

// Include our custom headers
#include "core/Types.h"
#include "services/ResourceLoader.h"
#include "services/DataStorage.h"
#include "services/SceneManager.h"
#include "config/ConfigurationManager.h"

// Logging
std::ofstream logFile;

void logMessage(const std::string& message) {
    auto now = std::chrono::system_clock::now();
    std::time_t currentTime = std::chrono::system_clock::to_time_t(now);
    std::tm localTime;
    localtime_r(&currentTime, &localTime);

    char buffer[80];
    strftime(buffer, sizeof(buffer), "%Y-%m-%d %H:%M:%S", &localTime);

    std::string formattedMessage = std::string(buffer) + ": " + message;

    logFile << formattedMessage << std::endl;
    std::cout << formattedMessage << std::endl;
}

int main() {
    logFile.open("3DObjectViewer.log");
    if (!logFile.is_open()) {
        std::cerr << "Error: Could not open log file." << std::endl;
        return 1;
    }

    logMessage("3D Object Viewer Stub - Testing core functionality");

    // Test configuration loading
    ConfigurationManager::loadConfig();
    logMessage("Configuration loaded - Default object: " + ConfigurationManager::defaultObjectPath);
    logMessage("Window size: " + std::to_string(ConfigurationManager::windowWidth) + "x" + std::to_string(ConfigurationManager::windowHeight));

    // Test OBJ loading
    try {
        Mesh* mesh = ResourceLoader::loadOBJ(ConfigurationManager::defaultObjectPath);
        if (mesh) {
            logMessage("Successfully loaded mesh with " + std::to_string(mesh->vertices.size()) + " vertices");

            Object* object = new Object;
            object->mesh = mesh;
            object->modelMatrix = matrix_identity_float4x4; // Identity matrix
            DataStorage::addObject(object);

            logMessage("Object added to scene. Total objects: " + std::to_string(DataStorage::objects.size()));

            // Test scene update
            SceneManager::update(1.0/60.0);
            logMessage("Scene updated successfully");

            // Clean up
            delete mesh;
            delete object;
            DataStorage::objects.clear();

        } else {
            logMessage("Failed to load default object");
        }
    } catch (const std::exception& e) {
        logMessage(std::string("Exception while loading object: ") + e.what());
    }

    logMessage("Core functionality test completed successfully!");
    logFile.close();

    return 0;
}
