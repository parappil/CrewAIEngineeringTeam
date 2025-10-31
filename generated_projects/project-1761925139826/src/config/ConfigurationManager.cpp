#include "ConfigurationManager.h"
#include <iostream>
#include <fstream>
#include <sstream>

// Forward declaration for logMessage (defined in main.cpp)
void logMessage(const std::string& message);

std::string ConfigurationManager::defaultObjectPath = DEFAULT_OBJECT_PATH;
int ConfigurationManager::windowWidth = DEFAULT_WINDOW_WIDTH;
int ConfigurationManager::windowHeight = DEFAULT_WINDOW_HEIGHT;

void ConfigurationManager::loadConfig() {
    std::ifstream file(CONFIG_FILE);
    if (!file.is_open()) {
        logMessage("Warning: Could not open config file. Using default settings.");
        return;
    }

    std::string line;
    while (std::getline(file, line)) {
        std::stringstream ss(line);
        std::string key, value;
        if (std::getline(ss, key, '=') && std::getline(ss, value)) {
            if (key == "default_object") {
                defaultObjectPath = value;
            } else if (key == "window_width") {
                try {
                    windowWidth = std::stoi(value);
                } catch (const std::invalid_argument& e) {
                    logMessage("Warning: Invalid window_width in config file. Using default.");
                }
            } else if (key == "window_height") {
                try {
                    windowHeight = std::stoi(value);
                } catch (const std::invalid_argument& e) {
                    logMessage("Warning: Invalid window_height in config file. Using default.");
                }
            }
        }
    }

    logMessage("Configuration loaded from " + CONFIG_FILE);
}
