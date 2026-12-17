counter = 100


def modify_global_counter():
    global counter
    print(f"在函数内部，修改前的 counter 值是: {counter}")
    counter = 200
    print(f"在函数内部，修改后的 counter 值是: {counter}")


print(f"调用函数前，全局 counter 的值是: {counter}")
modify_global_counter()
print(f"调用函数后，全局 counter 的值是: {counter}")
