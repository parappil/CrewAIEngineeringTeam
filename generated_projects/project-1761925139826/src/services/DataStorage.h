#ifndef DATA_STORAGE_H
#define DATA_STORAGE_H

#include "../core/Types.h"
#include <vector>

class DataStorage {
public:
    static std::vector<Object*> objects;

    static void addObject(Object* object);
};

#endif // DATA_STORAGE_H
