import random

secret = random.randint(0, 9999)

print("=== BRUTE FORCE GAME ===")
print("Trouve le code secret !")

while True:
    code = int(input("Code : "))

    if code == secret:
        print("ACCESS GRANTED !")
        break

    print("Trop bas" if code < secret else "Trop haut")
)
