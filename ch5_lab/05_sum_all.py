def sum_all(*numbers):
    total = 0
    for number in numbers:
        total += number
    return total


sum1 = sum_all(1, 2, 3)
print(f"1, 2, 3 的总和是: {sum1}")
sum2 = sum_all(10, 20, 30, 40, 50)
print(f"10, 20, 30, 40, 50 的总和是: {sum2}")
sum3 = sum_all()
print(f"不传递参数时，总和是: {sum3}")
