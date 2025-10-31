# Makefile for 3D Object Viewer

CXX = clang++
CXXFLAGS = -std=c++17 -Wall -Wextra -O2
FRAMEWORKS = -framework Metal -framework QuartzCore -framework Cocoa -framework Foundation
INCLUDES = -Isrc -Isrc/core -Isrc/services -Isrc/rendering -Isrc/config

TARGET = 3DObjectViewer
BUILD_DIR = build

SOURCES = \
    src/main.cpp \
    src/services/ResourceLoader.cpp \
    src/services/DataStorage.cpp \
    src/rendering/MetalRenderer.cpp \
    src/services/SceneManager.cpp \
    src/config/ConfigurationManager.cpp

OBJECTS = $(SOURCES:src/%.cpp=$(BUILD_DIR)/%.o)

all: $(TARGET)

$(TARGET): $(OBJECTS)
	$(CXX) $(CXXFLAGS) $(OBJECTS) $(FRAMEWORKS) -o $(TARGET)

$(BUILD_DIR)/%.o: src/%.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c $< -o $@

clean:
	rm -rf $(BUILD_DIR) $(TARGET)

run: $(TARGET)
	./$(TARGET)

.PHONY: all clean run
