def factorial(n):
    if n == 0 or n == 1:
        return 1
    else:
        return n * factorial(n - 1)


num_str = input("请输入一个非负整数来计算阶乘: ")
number = int(num_str)
if number < 0:
    print("错误: 负数没有阶乘。")
else:
    result = factorial(number)
    print(f"{number} 的阶乘是: {result}")
