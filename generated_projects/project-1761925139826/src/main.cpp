#include <iostream>
#include <vector>
#include <fstream>
#include <sstream>
#include <exception>
#include <stdexcept>
#include <chrono>
#include <ctime>
#include <Metal/Metal.hpp>
#include <QuartzCore/QuartzCore.hpp>

// Include necessary headers for UI (using Cocoa here)
#import <Cocoa/Cocoa.h>
#import <Foundation/Foundation.h>
#include <simd/simd.h>

// Include our custom headers
#include "core/Types.h"
#include "services/ResourceLoader.h"
#include "services/DataStorage.h"
#include "rendering/MetalRenderer.h"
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
    std::cout << formattedMessage << std::endl; // Also print to console
}

//Delegate Class
@interface AppDelegate : NSObject <NSApplicationDelegate> {
    NSWindow* window;
    NSView* metalView;
    MetalRenderer* renderer;
    CVDisplayLinkRef displayLink;
    NSTimer* timer;
}

- (void)applicationDidFinishLaunching:(NSNotification *)aNotification;
- (void)applicationWillTerminate:(NSNotification *)aNotification;
@property (nonatomic, assign) BOOL applicationShouldTerminateAfterLastWindowClosed; // Add this line

@end

@implementation AppDelegate

@synthesize applicationShouldTerminateAfterLastWindowClosed;

- (id)init {
    self = [super init];
    if (self) {
        renderer = new MetalRenderer();
        applicationShouldTerminateAfterLastWindowClosed = YES;
    }
    return self;
}

- (void)applicationDidFinishLaunching:(NSNotification *)aNotification {
    ConfigurationManager::loadConfig();

    NSRect windowRect = NSMakeRect(0, 0, ConfigurationManager::windowWidth, ConfigurationManager::windowHeight);

    window = [[NSWindow alloc] initWithContentRect:windowRect
                                          styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskResizable
                                            backing:NSBackingStoreBuffered
                                              defer:NO];

    [window setTitle:@"3D Object Viewer"];
    [window center];

    metalView = [[NSView alloc] initWithFrame:windowRect];
    [window setContentView:metalView];

    [window makeKeyAndOrderFront:self];

    if (!renderer->initialize()) {
        logMessage("Failed to initialize Metal renderer.");
        [NSApp terminate:self];
        return;
    }

    CAMetalLayer *metalLayer = [CAMetalLayer layer];
    metalLayer.setDevice(renderer->getDevice());
    metalLayer.setPixelFormat(MTL::PixelFormat::PixelFormatBGRA8Unorm);
    metalLayer.setFramebufferOnly(YES);

    [metalView setWantsLayer:YES];
    [metalView setLayer:metalLayer];

    // Load the default object
    try {
        Mesh* mesh = ResourceLoader::loadOBJ(ConfigurationManager::defaultObjectPath);
        if (mesh) {
            Object* object = new Object;
            object->mesh = mesh;
            object->modelMatrix = simd::float4x4(1.0f); // Identity matrix
            DataStorage::addObject(object);
        } else {
            logMessage("Failed to load default object.");
        }
    } catch (const std::exception& e) {
        logMessage(std::string("Exception while loading object: ") + e.what());
    }

    // Set up display link for rendering (preferred method)
    CVDisplayLinkCreateWithActiveCGDisplay(&displayLink);
    CVDisplayLinkSetOutputHandler(displayLink, ^(CVDisplayLinkRef displayLink) {
        @autoreleasepool {
            [self renderFrame];
        }
        return kCVReturnSuccess;
    });
    CVDisplayLinkStart(displayLink);

    // Alternatively, use NSTimer (less efficient)
    // timer = [NSTimer scheduledTimerWithTimeInterval:1.0/60.0 target:self selector:@selector(renderFrame) userInfo:nil repeats:YES];
}

- (void)renderFrame {
    SceneManager::update(1.0/60.0); // Example deltaTime
    renderer->render(metalView);
}

- (void)applicationWillTerminate:(NSNotification *)aNotification {
    // Insert code here to tear down your application
    CVDisplayLinkStop(displayLink);
    CVDisplayLinkRelease(displayLink);
    //[timer invalidate];
    delete renderer;

    // Clean up DataStorage
    for (Object* obj : DataStorage::objects) {
        delete obj->mesh;
        delete obj;
    }
    DataStorage::objects.clear();

    logFile.close();
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)theApplication {
    return applicationShouldTerminateAfterLastWindowClosed;
}

@end


int main() {
    logFile.open("3DObjectViewer.log");
    if (!logFile.is_open()) {
        std::cerr << "Error: Could not open log file." << std::endl;
        return 1;
    }

    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];

    AppDelegate* appDelegate = [[AppDelegate alloc] init];
    [NSApp setDelegate:appDelegate];
    [NSApp activateIgnoringOtherApps:YES];
    [NSApp run];

    return 0;
}

// Unit Tests
#ifdef UNIT_TESTING
#define CATCH_CONFIG_MAIN
#include "catch.hpp"

TEST_CASE("ResourceLoader can load a valid OBJ file", "[ResourceLoader]") {
    // Create a simple OBJ file for testing
    std::ofstream testFile("test.obj");
    testFile << "v 1.0 2.0 3.0\n";
    testFile << "f 1//1\n";
    testFile.close();

    Mesh* mesh = ResourceLoader::loadOBJ("test.obj");
    REQUIRE(mesh != nullptr);
    REQUIRE(mesh->vertices.size() == 1);
    REQUIRE(mesh->indices.size() == 1);

    // Clean up
    delete mesh;
    std::remove("test.obj");
}

TEST_CASE("ResourceLoader returns nullptr for invalid OBJ file", "[ResourceLoader]") {
    // Create an empty file
    std::ofstream testFile("invalid.obj");
    testFile.close();

    Mesh* mesh = ResourceLoader::loadOBJ("invalid.obj");
    REQUIRE(mesh == nullptr);

    // Clean up
    std::remove("invalid.obj");
}

TEST_CASE("ConfigurationManager loads configuration from file", "[ConfigurationManager]") {
    // Create a config file for testing
    std::ofstream configFile("test_config.txt");
    configFile << "default_object=test_object.obj\n";
    configFile << "window_width=1024\n";
    configFile << "window_height=768\n";
    configFile.close();

    ConfigurationManager::loadConfig();

    REQUIRE(ConfigurationManager::defaultObjectPath == "test_object.obj");
    REQUIRE(ConfigurationManager::windowWidth == 1024);
    REQUIRE(ConfigurationManager::windowHeight == 768);

    // Clean up
    ConfigurationManager::defaultObjectPath = DEFAULT_OBJECT_PATH;
    ConfigurationManager::windowWidth = DEFAULT_WINDOW_WIDTH;
    ConfigurationManager::windowHeight = DEFAULT_WINDOW_HEIGHT;
    std::remove("test_config.txt");
}

TEST_CASE("ConfigurationManager uses default values when config file is missing", "[ConfigurationManager]") {
    ConfigurationManager::loadConfig();

    REQUIRE(ConfigurationManager::defaultObjectPath == DEFAULT_OBJECT_PATH);
    REQUIRE(ConfigurationManager::windowWidth == DEFAULT_WINDOW_WIDTH);
    REQUIRE(ConfigurationManager::windowHeight == DEFAULT_WINDOW_HEIGHT);
}

TEST_CASE("DataStorage can add and store objects", "[DataStorage]") {
    Mesh* mesh = new Mesh;
    Object* object = new Object;
    object->mesh = mesh;
    DataStorage::addObject(object);

    REQUIRE(DataStorage::objects.size() == 1);
    REQUIRE(DataStorage::objects[0] == object);

    // Clean up
    delete mesh;
    delete object;
    DataStorage::objects.clear();
}

#endif

// Integration Tests (Illustrative - Requires UI Setup and Metal Context)
/*
These tests would ideally run within the application context, verifying
the integration between different modules.  Due to the complexity of
setting up a Metal context and UI in a test environment, these are
presented as illustrative examples.

To properly implement these, you would need to:
1.  Set up a testing target in Xcode.
2.  Initialize the Metal context and UI elements within the test environment.
3.  Use XCTest or similar framework for assertions.
*/

// End-to-End Tests (Illustrative - Requires UI Automation)
/*
These tests would simulate user interactions with the application,
verifying the entire workflow from UI input to rendering output.

Examples:
1.  Launch the application and verify that the default object is displayed.
2.  Load a different object from the UI and verify that it is rendered correctly.
3.  Manipulate the object's transformation using UI controls and verify that the rendering updates accordingly.

To implement these, you would typically use:
1.  macOS UI Automation tools (e.g., AppleScript, UI scripting).
2.  A testing framework that supports UI automation (e.g., XCTest with UI testing).
*/
