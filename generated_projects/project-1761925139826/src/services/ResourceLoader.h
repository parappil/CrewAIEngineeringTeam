#ifndef RESOURCE_LOADER_H
#define RESOURCE_LOADER_H

#include "../core/Types.h"
#include <string>

class ResourceLoader {
public:
    static Mesh* loadOBJ(const std::string& filePath);
};

#endif // RESOURCE_LOADER_H
