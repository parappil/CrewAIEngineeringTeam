#ifndef CONFIGURATION_MANAGER_H
#define CONFIGURATION_MANAGER_H

#include <string>

// Configuration constants
const std::string CONFIG_FILE = "config.txt";
const std::string DEFAULT_OBJECT_PATH = "default.obj";
const int DEFAULT_WINDOW_WIDTH = 800;
const int DEFAULT_WINDOW_HEIGHT = 600;

class ConfigurationManager {
public:
    static void loadConfig();

    static std::string defaultObjectPath;
    static int windowWidth;
    static int windowHeight;
};

#endif // CONFIGURATION_MANAGER_H
