#include "MetalRenderer.h"
#include "../services/DataStorage.h"
#include "../core/Types.h"

// Forward declaration for logMessage (defined in main.cpp)
void logMessage(const std::string& message);

// Metal shader source (embedded as string)
const char* shaderSource = R"(
#include <metal_stdlib>
using namespace metal;

struct VertexIn {
    float3 position [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 texCoord [[attribute(2)]];
};

struct VertexOut {
    float4 position [[position]];
    float3 normal;
    float2 texCoord;
};

struct Uniforms {
    float4x4 modelMatrix;
    float4x4 viewMatrix;
    float4x4 projectionMatrix;
};

vertex VertexOut vertexShader(VertexIn in [[stage_in]],
                             constant Uniforms& uniforms [[buffer(1)]]) {
    VertexOut out;
    out.position = uniforms.projectionMatrix * uniforms.viewMatrix * uniforms.modelMatrix * float4(in.position, 1.0);
    out.normal = in.normal;
    out.texCoord = in.texCoord;
    return out;
}

fragment float4 fragmentShader(VertexOut in [[stage_in]]) {
    return float4(0.5, 0.7, 1.0, 1.0); // Light blue color
}
)";

MetalRenderer::MetalRenderer()
    : device(nullptr), commandQueue(nullptr), pipelineState(nullptr),
      vertexBuffer(nullptr), shaderLibrary(nullptr), vertexFunction(nullptr), fragmentFunction(nullptr) {}

MetalRenderer::~MetalRenderer() {
    if (vertexBuffer) vertexBuffer->release();
    if (pipelineState) pipelineState->release();
    if (vertexFunction) vertexFunction->release();
    if (fragmentFunction) fragmentFunction->release();
    if (shaderLibrary) shaderLibrary->release();
    if (commandQueue) commandQueue->release();
    if (device) device->release();
}

bool MetalRenderer::initialize() {
    device = MTL::CreateSystemDefaultDevice();
    if (!device) {
        logMessage("Error: Could not create Metal device.");
        return false;
    }

    commandQueue = device->newCommandQueue();
    if (!commandQueue) {
        logMessage("Error: Could not create command queue.");
        return false;
    }

    createShaders();
    createBuffers();

    logMessage("Metal renderer initialized successfully.");
    return true;
}

void MetalRenderer::createShaders() {
    NS::Error* error = nullptr;

    // Create shader library from source
    NS::String* sourceString = NS::String::string(shaderSource, NS::UTF8StringEncoding);
    shaderLibrary = device->newLibrary(sourceString, nullptr, &error);

    if (!shaderLibrary) {
        logMessage("Error: Could not create shader library.");
        return;
    }

    // Get shader functions
    vertexFunction = shaderLibrary->newFunction(NS::String::string("vertexShader", NS::UTF8StringEncoding));
    fragmentFunction = shaderLibrary->newFunction(NS::String::string("fragmentShader", NS::UTF8StringEncoding));

    if (!vertexFunction || !fragmentFunction) {
        logMessage("Error: Could not create shader functions.");
        return;
    }

    // Create render pipeline
    MTL::RenderPipelineDescriptor* pipelineDescriptor = MTL::RenderPipelineDescriptor::alloc()->init();
    pipelineDescriptor->setVertexFunction(vertexFunction);
    pipelineDescriptor->setFragmentFunction(fragmentFunction);
    pipelineDescriptor->colorAttachments()->object(0)->setPixelFormat(MTL::PixelFormat::PixelFormatBGRA8Unorm);

    // Vertex descriptor
    MTL::VertexDescriptor* vertexDescriptor = MTL::VertexDescriptor::alloc()->init();
    vertexDescriptor->attributes()->object(0)->setFormat(MTL::VertexFormat::VertexFormatFloat3);
    vertexDescriptor->attributes()->object(0)->setOffset(0);
    vertexDescriptor->attributes()->object(0)->setBufferIndex(0);

    vertexDescriptor->attributes()->object(1)->setFormat(MTL::VertexFormat::VertexFormatFloat3);
    vertexDescriptor->attributes()->object(1)->setOffset(sizeof(float) * 3);
    vertexDescriptor->attributes()->object(1)->setBufferIndex(0);

    vertexDescriptor->attributes()->object(2)->setFormat(MTL::VertexFormat::VertexFormatFloat2);
    vertexDescriptor->attributes()->object(2)->setOffset(sizeof(float) * 6);
    vertexDescriptor->attributes()->object(2)->setBufferIndex(0);

    vertexDescriptor->layouts()->object(0)->setStride(sizeof(Vertex));
    pipelineDescriptor->setVertexDescriptor(vertexDescriptor);

    pipelineState = device->newRenderPipelineState(pipelineDescriptor, &error);
    if (!pipelineState) {
        logMessage("Error: Could not create render pipeline state.");
    }

    pipelineDescriptor->release();
    vertexDescriptor->release();
}

void MetalRenderer::createBuffers() {
    // Create a simple triangle for testing
    Vertex vertices[] = {
        {{-0.5f, -0.5f, 0.0f}, {0.0f, 0.0f, 1.0f}, {0.0f, 0.0f}},
        {{0.5f, -0.5f, 0.0f}, {0.0f, 0.0f, 1.0f}, {1.0f, 0.0f}},
        {{0.0f, 0.5f, 0.0f}, {0.0f, 0.0f, 1.0f}, {0.5f, 1.0f}}
    };

    vertexBuffer = device->newBuffer(vertices, sizeof(vertices), MTL::ResourceOptionCPUCacheModeDefault);
}

void MetalRenderer::render(NS::View* view) {
    if (!device || !commandQueue || !pipelineState) return;

    MTL::RenderPassDescriptor* renderPassDescriptor = view->currentRenderPassDescriptor();
    if (!renderPassDescriptor) return;

    MTL::CommandBuffer* commandBuffer = commandQueue->commandBuffer();
    if (!commandBuffer) return;

    MTL::RenderCommandEncoder* renderEncoder = commandBuffer->renderCommandEncoder(renderPassDescriptor);
    if (!renderEncoder) {
        commandBuffer->release();
        return;
    }

    // Set up rendering
    renderEncoder->setRenderPipelineState(pipelineState);
    renderEncoder->setVertexBuffer(vertexBuffer, 0, 0);

    // Set up uniforms (model, view, projection matrices)
    struct Uniforms {
        simd::float4x4 modelMatrix;
        simd::float4x4 viewMatrix;
        simd::float4x4 projectionMatrix;
    } uniforms;

    uniforms.modelMatrix = matrix_identity_float4x4;
    uniforms.viewMatrix = matrix_identity_float4x4;
    uniforms.projectionMatrix = matrix_identity_float4x4;

    // For each object in the scene, render it
    for (Object* obj : DataStorage::objects) {
        if (obj && obj->mesh && !obj->mesh->vertices.empty()) {
            uniforms.modelMatrix = obj->modelMatrix;

            // Create vertex buffer for this object
            MTL::Buffer* objectBuffer = device->newBuffer(
                obj->mesh->vertices.data(),
                obj->mesh->vertices.size() * sizeof(Vertex),
                MTL::ResourceOptionCPUCacheModeDefault
            );

            renderEncoder->setVertexBuffer(objectBuffer, 0, 0);
            renderEncoder->setVertexBytes(&uniforms, sizeof(Uniforms), 1);

            // Draw the object
            renderEncoder->drawPrimitives(
                MTL::PrimitiveType::PrimitiveTypeTriangle,
                0,
                obj->mesh->vertices.size()
            );

            objectBuffer->release();
        }
    }

    renderEncoder->endEncoding();
    commandBuffer->presentDrawable(view->currentDrawable());
    commandBuffer->commit();

    renderEncoder->release();
    commandBuffer->release();
}

MTL::Device* MetalRenderer::getDevice() const {
    return device;
}
