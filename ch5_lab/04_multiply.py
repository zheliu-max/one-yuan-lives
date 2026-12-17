def multiply(x, y=2):
    return x * y


result_one_param = multiply(5)
print(f"只传递一个参数 5 时，结果是: {result_one_param}")
result_two_params = multiply(5, 3)
print(f"传递两个参数 5 和 3 时，结果是: {result_two_params}")
