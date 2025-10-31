cmake_minimum_required(VERSION 3.16)
project(3DObjectViewer)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Find required frameworks
find_library(METAL_LIBRARY Metal REQUIRED)
find_library(QUARTZCORE_LIBRARY QuartzCore REQUIRED)
find_library(COCOA_LIBRARY Cocoa REQUIRED)
find_library(FOUNDATION_LIBRARY Foundation REQUIRED)

# Include directories
include_directories(src)

# Source files
set(SOURCES
    src/main.cpp
    src/core/Types.h
    src/services/ResourceLoader.cpp
    src/services/DataStorage.cpp
    src/rendering/MetalRenderer.cpp
    src/services/SceneManager.cpp
    src/config/ConfigurationManager.cpp
)

# Create executable
add_executable(${PROJECT_NAME} ${SOURCES})

# Link frameworks
target_link_libraries(${PROJECT_NAME}
    ${METAL_LIBRARY}
    ${QUARTZCORE_LIBRARY}
    ${COCOA_LIBRARY}
    ${FOUNDATION_LIBRARY}
)

# Set compiler flags for macOS
if(APPLE)
    set_target_properties(${PROJECT_NAME} PROPERTIES
        MACOSX_BUNDLE TRUE
        MACOSX_BUNDLE_GUI_IDENTIFIER "com.example.3dobjectviewer"
        MACOSX_BUNDLE_BUNDLE_NAME "3D Object Viewer"
        MACOSX_BUNDLE_BUNDLE_VERSION "1.0"
        MACOSX_BUNDLE_SHORT_VERSION_STRING "1.0"
    )
endif()
