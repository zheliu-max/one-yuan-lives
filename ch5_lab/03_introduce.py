def introduce(name, age):
    print(f"大家好，我叫 {name}，我今年 {age} 岁。")


print("--- 使用位置参数 ---")
introduce("张三", 18)
print("--- 使用关键字参数 ---")
introduce(age=19, name="李四")
